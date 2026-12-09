import { useEffect, useRef, useState } from "react";
import {
  Animated,
  AppState,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
} from "react-native";
import { DeviceMotion } from "expo-sensors";
import {
  BOARD,
  initialBall,
  makeMaze,
  neutral,
  nextDelay,
  step,
  tilt,
  type Attitude,
  type Maze,
  type Point,
} from "./maze";
import { blue, btn, icon, muted, st } from "./ui";

// One countdown per running app. A due game waits for the blocking UI to go away.
export function useMaze(blocked: boolean) {
  const [visible, setVisible] = useState(true);
  const remaining = useRef(0);
  useEffect(() => {
    if (visible) {
      remaining.current = nextDelay();
      return;
    }
    let last = Date.now(),
      active = AppState.currentState === "active";
    function tick(allowOpen = true) {
      const now = Date.now();
      if (active)
        remaining.current = Math.max(
          0,
          remaining.current - Math.max(0, now - last),
        );
      last = now;
      if (
        allowOpen &&
        active &&
        !remaining.current &&
        !blocked &&
        !Keyboard.isVisible() &&
        !TextInput.State?.currentlyFocusedInput?.()
      )
        setVisible(true);
    }
    const sub = AppState.addEventListener("change", (state) => {
      tick(false);
      active = state === "active";
    });
    const timer = setInterval(tick, 500);
    return () => {
      tick(false);
      clearInterval(timer);
      sub.remove();
    };
  }, [visible, blocked]);
  return {
    visible,
    open: () => setVisible(true),
    close: () => setVisible(false),
  };
}
function Board({
  maze,
  side,
  onWin,
  drag,
}: {
  drag: (held: boolean) => void;
  maze: Maze;
  side: number;
  onWin: () => void;
}) {
  const scale = side / BOARD;
  const [position] = useState(() => new Animated.ValueXY(maze.start));
  const [active, setActive] = useState(AppState.currentState !== "background");
  const [fallback, setFallback] = useState(false);
  const [won, setWon] = useState(false);
  const ball = useRef(initialBall(maze)),
    pointer = useRef<Point | null>(null);
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const win = useRef(onWin);
  win.current = onWin;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setActive(state === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!active || won) return;
    let disposed = false,
      frame = 0,
      last = 0,
      base: Attitude | undefined,
      input = neutral();
    let sensor: ReturnType<typeof DeviceMotion.addListener> | undefined;
    const timeout = setTimeout(() => {
      if (!base) setFallback(true);
    }, 1800);
    async function connect() {
      try {
        if (!(await DeviceMotion.isAvailableAsync())) {
          if (!disposed) setFallback(true);
          return;
        }
        if (disposed) return;
        const permission = await DeviceMotion.requestPermissionsAsync();
        if (disposed) return;
        if (!permission.granted) {
          setFallback(true);
          return;
        }
        DeviceMotion.setUpdateInterval(16);
        sensor = DeviceMotion.addListener(({ rotation, orientation }) => {
          if (
            disposed ||
            !rotation ||
            !Number.isFinite(rotation.beta) ||
            !Number.isFinite(rotation.gamma)
          )
            return;
          // Android reports display rotation, iOS reports device rotation.
          const angle = landscape
            ? Platform.OS === "android"
              ? -orientation
              : orientation
            : 0;
          const reading = {
            beta: rotation.beta,
            gamma: rotation.gamma,
            orientation: angle,
          };
          if (!base || base.orientation !== angle) {
            base = reading;
            input = neutral();
            setFallback(false);
            clearTimeout(timeout);
          }
          input = tilt(base, reading, input);
        });
      } catch {
        if (!disposed) setFallback(true);
      }
    }
    void connect();
    function animate(now: number) {
      if (disposed) return;
      const b = ball.current,
        point = pointer.current;
      const control = point
        ? { x: (point.x - b.x) / 60, y: (point.y - b.y) / 60 }
        : input;
      step(maze, b, control, last ? (now - last) / 1000 : 0);
      last = now;
      position.setValue({ x: b.x, y: b.y });
      if (b.complete) {
        setWon(true);
        return;
      }
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      sensor?.remove();
      pointer.current = null;
      ball.current.vx = ball.current.vy = 0;
    };
  }, [active, landscape, maze, position, won]);
  useEffect(() => {
    if (!won || !active) return;
    const timer = setTimeout(() => win.current(), 450);
    return () => clearTimeout(timer);
  }, [won, active]);
  function touch(e: GestureResponderEvent) {
    pointer.current = {
      x: e.nativeEvent.locationX / scale,
      y: e.nativeEvent.locationY / scale,
    };
  }
  function release() {
    pointer.current = null;
    drag(false);
  }
  function disk(p: Point, r: number, color: string) {
    return {
      position: "absolute" as const,
      left: (p.x - r) * scale,
      top: (p.y - r) * scale,
      width: 2 * r * scale,
      height: 2 * r * scale,
      borderRadius: r * scale,
      backgroundColor: color,
    };
  }
  return (
    <>
      <Text
        style={[
          st.caption,
          { marginTop: 10, marginBottom: 18, color: won ? "#13874b" : muted },
        ]}
        accessibilityLiveRegion="polite"
      >
        {won
          ? "Лабиринт пройден!"
          : fallback
            ? "Ведите пальцем по полю, чтобы довести шарик до цели."
            : "Наклоняйте телефон, чтобы провести шарик через лабиринт."}
      </Text>
      <View
        accessibilityLabel="Лабиринт. Проведите шарик к зелёной цели наклоном или пальцем"
        style={{
          alignSelf: "center",
          width: side,
          height: side,
          backgroundColor: "#f2f6ff",
          borderRadius: 15,
        }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          drag(true);
          touch(e);
        }}
        onResponderMove={touch}
        onResponderRelease={release}
        onResponderTerminate={release}
        onResponderTerminationRequest={() => false}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={disk(maze.start, 17, "#dfebff")} />
          <View
            style={[
              disk(maze.goal, 23, "#dcf4e6"),
              {
                alignItems: "center",
                justifyContent: "center",
                borderColor: "#a5d6b7",
                borderWidth: 2 * scale,
              },
            ]}
          >
            {icon("check", "#13874b", 24 * scale)}
          </View>
          {maze.walls.map((w, i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                backgroundColor: "#234775",
                left: w.x * scale,
                top: w.y * scale,
                width: w.w * scale,
                height: w.h * scale,
              }}
            />
          ))}
          <Animated.View
            style={[
              disk(neutral(), maze.radius, blue),
              {
                elevation: 3,
                shadowColor: blue,
                shadowRadius: 5,
                shadowOpacity: 0.3,
                shadowOffset: { width: 0, height: 3 },
                transform: [
                  { translateX: Animated.multiply(position.x, scale) },
                  { translateY: Animated.multiply(position.y, scale) },
                ],
              },
            ]}
          >
            <View style={disk({ x: 7, y: 7 }, 3, "#8cb7ff")} />
          </Animated.View>
        </View>
      </View>
    </>
  );
}
export function MazeDialog({ close }: { close: () => void }) {
  const [maze] = useState(() =>
    makeMaze(Date.now() ^ Math.floor(Math.random() * 100000)),
  );
  const [dragging, drag] = useState(false);
  const [round, restart] = useState(0);
  const { width, height } = useWindowDimensions();
  const cardWidth = Math.min(width - 36, 390);
  const side = Math.min(cardWidth - 44, Math.max(180, height - 350));
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      supportedOrientations={["portrait", "landscape-left", "landscape-right"]}
      onRequestClose={close}
    >
      <View
        style={[
          st.overlay,
          {
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#17305275",
          },
        ]}
      >
        <View
          style={{
            width: cardWidth,
            maxHeight: "94%",
            backgroundColor: "white",
            borderRadius: 22,
            overflow: "hidden",
          }}
        >
          <ScrollView
            scrollEnabled={!dragging}
            bounces={false}
            contentContainerStyle={{
              paddingHorizontal: 22,
              paddingTop: 25,
              paddingBottom: 14,
            }}
          >
            <Text
              accessibilityRole="header"
              style={[st.h1, { fontSize: 28, lineHeight: 34 }]}
            >
              А вы точно сосредоточены?
            </Text>
            <Board
              key={round}
              drag={drag}
              maze={maze}
              side={side}
              onWin={close}
            />
            <View style={{ marginTop: 22 }}>
              {btn("Заново", () => {
                drag(false);
                restart((n) => n + 1);
              })}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={close}
              style={{ paddingVertical: 13, marginTop: 4 }}
            >
              <Text style={[st.caption, st.center]}>Позже</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
