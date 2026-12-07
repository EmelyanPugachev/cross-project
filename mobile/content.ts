export const documents = [
  ["Паспорт", "Все страницы"],
  ["СНИЛС", "Страховой номер"],
  ["Аккаунт MAX", "Подтверждение учётной записи"],
  ["Выписка из диспансеров", "Заключения специалистов"],
  ["Справка об отсутствии справок", "Подписанный экземпляр"],
  ["Справка об обучении", "Текущий семестр"],
  ["Согласие на обработку данных", "Подписанный экземпляр"],
  ["Выписка из зачётной книжки", "Все дисциплины"],
  ["Справка об отсутствии задолженности", "По месту обучения"],
];
export const stages = [
  "Проверка анкеты",
  "Идентификация пользователя",
  "Проверка документов",
  "Согласование кафедрой",
  "Рассмотрение учебной частью",
  "Подтверждение доступа",
  "Активация учётной записи",
];
export const offers = [
  ["Регистрация без согласований", 149],
  ["Пропустить проверку документов", 179],
  ["Ввести номер самостоятельно", 199],
  ["Выбрать дату без пролистывания", 249],
  ["Создать пароль без ограничений", 289],
  ["Ускорить рассмотрение заявления", 659],
] as const;
export function checkPasswordRule(
  rule: { type: string; value: unknown },
  text: string,
) {
  const v: any = rule.value;
  switch (rule.type) {
    case "minimum":
      return Array.from(text).length >= v;
    case "hasCyrillic":
      return /[А-Яа-яЁё]/.test(text);
    case "hasDigit":
      return /[0-9]/.test(text);
    case "contains":
      return text.toLowerCase().includes(String(v).toLowerCase());
    case "endsDigit":
      return /[0-9]$/.test(text);
    case "startsUpper":
      return /^[А-ЯЁA-Z]/.test(text);
    case "countChar":
      return text.split(v[0]).length - 1 === v[1];
    case "digitCount":
      return (text.match(/[0-9]/g) || []).length >= v;
    case "noSpaces":
      return !/\s/.test(text);
    case "endsLetter":
      return /[A-Za-zА-Яа-яЁё]$/.test(text);
    case "startsLetter":
      return /^[A-Za-zА-Яа-яЁё]/.test(text);
    case "evenLength":
      return Array.from(text).length % 2 === 0;
    case "hasUpper":
      return /[А-ЯЁA-Z]/.test(text);
    case "endsWith":
      return text.endsWith(v);
    case "letterCount":
      return (text.match(/[A-Za-zА-Яа-яЁё]/g) || []).length >= v;
    case "startsDigit":
      return /^[0-9]/.test(text);
    case "hasLatin":
      return /[A-Za-z]/.test(text);
    case "noAdjacentRepeat":
      return !/(.)\1/.test(text);
    default:
      return false;
  }
}
