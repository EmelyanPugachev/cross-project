const {withStringsXml}=require('expo/config-plugins')
module.exports=config=>withStringsXml(config,c=>{
 const label=c.modResults.resources.string.find(x=>x.$.name==='app_name')
 if(label)label._='Зачётка'
 return c
})
