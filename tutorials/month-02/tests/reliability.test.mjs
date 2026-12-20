import {test} from 'node:test'
import {verify} from '../scripts/check.mjs'
for(const part of ['health','trace','isolation','once','limit','concurrent','recover']){
  test(part,()=>verify(part))
}
