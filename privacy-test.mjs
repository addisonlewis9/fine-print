import assert from 'node:assert/strict'
import {analyze,discover,kind} from './engine.js'
const scan=text=>analyze([{tag:'Privacy',text}])
assert.equal(analyze([]).title,'Too little evidence')
assert.equal(scan('We do not sell personal data.').flagged,false)
assert.equal(scan('We do not sell your data, but we share your information with advertising partners.').flagged,true)
assert.equal(scan('We never sell personal data except with your consent.').hits[0].flag,'Conditional')
assert.deepEqual(scan('Our service providers receive your account information.').names,['Service providers'])
assert.equal(scan('We retain your data indefinitely.').flagged,true)
assert.equal(kind('Privacy settings'),'')
assert.equal(kind('Terms of Service'),'Terms')
assert.deepEqual(discover([['Privacy','javascript:alert(1)'],['Privacy','https://another.example/'],['Privacy Policy','/privacy'],['Terms','/terms'],['Terms','/terms']], 'https://shop.example/').map(d=>d.href),['https://shop.example/privacy','https://shop.example/terms'])
console.log('Privacy scanner checks passed')
