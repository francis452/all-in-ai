// 仅允许下列元数据进入日志，不能直接序列化 event、错误对象或请求体。
export function audit(traceId:string, action:string, status:number, code:string, ms:number) {
  console.log(JSON.stringify({ time:new Date().toISOString(), traceId, action, status, code, ms }))
}
