import {appendFileSync} from 'node:fs'
const key=process.env.KAKAO_JAVASCRIPT_KEY
if(key && !/^[a-f0-9]{32}$/i.test(key))throw Error('Invalid Kakao JavaScript key')
if(key)appendFileSync('public/config.js','\nwindow.kakaoMapKey='+JSON.stringify(key)+';\n')
