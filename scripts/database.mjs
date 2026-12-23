import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
export async function database(){
 const db=new PGlite()
 const schema=fs.readFileSync('database/schema.sql','utf8')
 await db.exec(schema)
 return {db,query:async (text,args)=>(await db.query(text,args)).rows}
}
