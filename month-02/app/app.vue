<script setup lang="ts">
type Row={id:string,state:string,attempts:number,mode:string,verdict:string,reason?:string,summary?:string}
const user=ref(''),selected=ref('A'),pin=ref(''),busy=ref(false)
const rows=ref<Row[]>([]),current=ref<Row>(),receipt=ref(''),attachment=ref('')
const traces=ref<string[]>([])
const mode=ref('normal'), verdict=ref('fail'), reason=ref('R101 筛选后仍请求第 3 页')
let key=''
const names:Record<string,string>={pending:'等待处理',running:'处理中',retry:'可以重试',failed:'次数已用尽',done:'已完成'}
const kinds:Record<string,string>={normal:'正常',once:'首次超时',always:'持续超时'}
async function call(action:string,args:Record<string,string>={}){
  const r=await fetch('/api/lab',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...args})})
  const data=await r.json()
  traces.value=[r.status+'  '+action+'  '+data.code+'  ·  '+data.traceId,...traces.value].slice(0,12)
  if(r.status===401) clear()
  return data
}
function clear(){
  user.value=''
  current.value=undefined
  rows.value=[]
  attachment.value=''
  key=''
  reason.value='R101 筛选后仍请求第 3 页'
}
async function safely(fn:()=>Promise<void>){
  if(busy.value) return
  busy.value=true
  receipt.value=''
  try{ await fn() }catch{receipt.value='无法确认请求结果。检查终端 A，恢复后刷新列表。'}
  finally{busy.value=false}
}
async function refresh(){
  const r=await call('list')
  if(r.code!=='OK'){receipt.value=r.code;return}
  user.value=r.data.user
  rows.value=r.data.rows
}
async function login(){
  const r=await call('login',{user:selected.value,pin:pin.value.trim()})
  pin.value=''
  if(r.code==='OK') await refresh()
  else receipt.value='登录失败 · '+r.code
}
async function read(id:string){
  const r=await call('detail',{id})
  if(r.code==='OK'){current.value=r.data;attachment.value=''}
  else receipt.value=r.code
}
function invalidate(){key=''}
async function create(){
  key ||= crypto.randomUUID()
  const r=await call('create',{key,reason:reason.value,mode:mode.value,verdict:verdict.value})
  if(!r.data?.id){receipt.value=r.code;return}
  key=''
  await read(r.data.id)
  await refresh()
  receipt.value='已保存 · '+r.data.id
}
async function processTask(){
  const id=current.value!.id
  for(let i=0;i<3;i++){
    const result=await call('run',{id})
    receipt.value=result.code
    if(result.code!=='STEP_TIMEOUT')break
    if(i<2)await new Promise(done=>setTimeout(done,300*2**i))
  }
  await read(id)
  await refresh()
}
async function getFile(){
  const r=await call('evidence',{id:current.value!.id})
  attachment.value=r.data?.content || r.code
}
async function exit(){
  await call('logout')
  clear()
  traces.value=[]
}
</script>
<template>
  <header><div class="wrap bar">
    <div class="logo"><i>✓</i><b>回归复核台</b></div>
    <span class="tag">第 2 个月　 /　仅本机模拟数据</span>
    <button v-if="user" class="quiet" :disabled="busy" @click="safely(exit)">退出账号 {{user}}</button>
  </div></header>
  <main class="wrap">
    <template v-if="!user">
      <p class="eyebrow">练习 05　/　访问控制</p>
      <h1>进入个人复核区</h1>
      <div class="grid">
        <form @submit.prevent="safely(login)">
          <label>练习账号<select v-model="selected"><option>A</option><option>B</option></select></label>
          <label>本机练习口令<input v-model="pin" type="password" autocomplete="off" /></label>
          <button :disabled="busy">登录</button>
        </form>
        <section><h2>怎样取口令</h2><p>打开第 21 课，用终端 B 复制选中账号的口令，再粘贴到左侧。账号 A、B 使用不同口令。</p><p>如果刷新页面或服务重启，请重新登录。</p></section>
      </div>
    </template>
    <template v-else>
      <p class="eyebrow">账号 {{user}}　/　订单筛选</p>
      <h1>核对证据，生成报告</h1>
      <div class="grid">
        <form @submit.prevent="safely(create)">
          <h2>新建复核</h2>
          <p>筛选后应回到第 1 页。R101 实际请求第 3 页，列表为空。</p>
          <fieldset :disabled="busy" @input="invalidate">
            <div class="grid slim">
              <label>人工结论<select v-model="verdict"><option value="fail">未通过</option><option value="pass">通过</option><option value="unknown">证据不足</option></select></label>
              <label>任务模式<select v-model="mode"><option v-for="(name,k) in kinds" :key="k" :value="k">{{name}}</option></select></label>
            </div>
            <label>复核理由<textarea v-model="reason" rows="2" maxlength="300" /></label>
            <button>保存报告</button>
          </fieldset>
        </form>
        <section>
          <h2>当前任务</h2>
          <p v-if="!current">保存后，在这里点“执行任务”。也可以从下方列表选择一条记录。</p>
          <template v-else>
            <code>{{current.id}}</code>
            <p>{{kinds[current.mode]}}　·　{{names[current.state]}}　·　已尝试 {{current.attempts}} 次</p>
            <p v-if="current.summary" class="success">{{current.summary}}</p>
            <button :disabled="busy" @click="safely(processTask)">{{busy?'请求中…':'执行任务'}}</button>
            <button class="quiet" :disabled="busy" @click="safely(getFile)">查看附件</button>
            <p v-if="attachment" class="evidence">{{attachment}}</p>
          </template>
        </section>
      </div>
    </template>
    <p v-if="receipt" role="status">{{receipt}}</p>
    <section class="history"><h2>请求记录</h2>
      <p v-if="!traces.length">最近的记录显示在第一行。每次请求都有独立编号。</p>
      <code v-for="line in traces" :key="line">{{line}}</code>
    </section>
    <section v-if="user" class="history">
      <h2>我的报告 <button class="quiet" :disabled="busy" @click="safely(refresh)">刷新列表</button></h2>
      <p v-if="!rows.length">暂无记录</p>
      <p v-for="r in rows" :key="r.id"><button class="quiet" :disabled="busy" @click="safely(()=>read(r.id))">打开</button>{{kinds[r.mode]}} · {{names[r.state]}} · {{r.id}}</p>
    </section>
  </main>
</template>
<style src="./style.css"></style>
<style>
input,select{display:block;font:inherit;font-weight:400;border:1px solid #b4c8c2;border-radius:7px;width:100%;margin:5px 0 15px;padding:9px;color:#173e39;background:#f8faf9}
button{margin:3px 9px 3px 0}.history{margin:16px 0}.history code{margin:4px 0}.slim{margin:0;grid-template-columns:1fr 1fr}
fieldset{min-width:0;margin:0}.history button{font-size:13px}main{padding-top:28px}
</style>
