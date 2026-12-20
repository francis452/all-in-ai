import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
export const home = resolve(process.env.REVIEW2_HOME || homedir()+'/.review-lab-month02')
export const port=55433
export const config={host:'127.0.0.1',port,database:'reliability_lab',username:'review_labs',max:1,connect_timeout:3}
export const password=(name='app')=>readFileSync(resolve(home,name+'.txt'),'utf8').trim()
export const base='http://127.0.0.1:3102'
export const stage=resolve(home,'stage')
