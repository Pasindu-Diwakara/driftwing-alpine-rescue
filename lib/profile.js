// Basic moderation, not a comprehensive language or impersonation filter.
export function normalizePilot(value){
 if(typeof value!=='string'||value.length>150)return null
 const name=value.normalize('NFKC').trim().replace(/ +/g,' ')
 if(!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .'’_-]{0,23}$/u.test(name))return null
 const plain=name.normalize('NFKD').toLowerCase().replace(/[013457]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'})[c]).replace(/[^\p{L}]/gu,'')
 if(/fuck|shit|bitch|asshole|nigg(er|a)|faggot|cunt/u.test(plain)||/හුත්ත|පකයා|හුකන/u.test(name))return null
 return name
}
