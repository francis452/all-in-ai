# 第 4～6 个月｜用 Python 和 FastAPI 接手一次企业集成

[返回 13 周](../README.md) · [每周交付练习](../agent-track.md#delivery) · [长期路线](../../career-plan-2027.md)

前三个月已经能用 TypeScript 做工单助手、销售工具和评测。现在扮演接手集成的工程师。运营同事提出一个问题，“总部收到一份区域汇总，又收到一份商品明细，怎么知道两份表能不能一起用？”

目标是从确认业务规则到交付一个可复验的接口。保留原工程，在工程外的新练习目录手写以下完整文件。个人练习只用虚构样本，无需云端模型。已入职时，优先处理团队授权的真实任务，在允许的环境中应用相同方法。未入职时每周保留求职与复盘时间，以下实验按需要拆分。

| 时间 | 动手任务 | 谁来验收、验什么 |
|---|---|---|
| 第 4 个月 | 用 Python 复算评测、读 JSON、对齐 TS 与 Python 数据含义 | 分析员能从总额查回分项，研发能复现错行 |
| 第 5 个月 | FastAPI 接口、跨语言请求、异常与回退 | 调用方能区分格式错误、对账不平和服务不可用 |
| 第 6 个月 | 组织一次试用，选做采购申请演练，整理可复用代码 | 业务负责人能判断是否继续，下一位开发者能复测和停用 |

## 第 4 个月 · 先约定数据含义

**第一周**　先做 [D89 的 Python 复算](../week-13/README.md#d89)。字典记录题号到结果的映射，集合核对题号全集，异常阻止输出不可靠的结论。尝试在副本中重复一条 Q03，确认复算能识别重复。保留原报告。

**第二周**　访谈后写下以下约定。在真实客户项目中，请数据负责人批准字段、可见范围和保留时间。

| 字段 | 本次规则 | 谁负责 |
|---|---|---|
| shop、月份、paid 状态 | 由 TS 工具在服务端限定，只使用模拟 shop 的 2026 年第四季度 | 数据提供方 |
| label 和 oct、nov、dec | 本次只核华东，商品名不重复，三个月都是非负整元，0 合法 | 调用方 |
| delta | 12 月减 10 月，单位元，可为负 | Python 重新计算 |
| 核对通过 | 明细逐月合计等于区域数，且所有变化量正确 | 分析员复核 |

**第三周**　在已完成 [D40](../week-06/README.md#d40) 且根依赖已安装的 OpsMind 副本中运行。以下三步在同一个 PowerShell 7 窗口操作。`$work` 只指向本次新建的临时实验目录，另开终端时记得切换到命令打印的路径。需要长期保留时另存手写源码。

```powershell
$work = Join-Path ([IO.Path]::GetTempPath()) ('fde-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work
@'
import { shop, analyst, request } from './tests/shop.mjs'
import { salesTurn } from './server/agent/sales.ts'
import { writeFile } from 'node:fs/promises'
const db = await shop()
try {
  const all = await salesTurn(db, analyst, request('s1', { by: 'region' }))
  const split = await salesTurn(db, analyst, request('s2', { by: 'product' }))
  const area = all.rows.find(row => row.label === split.scope)
  if (!area) throw new Error('NO_AREA')
  await writeFile(process.argv[2], JSON.stringify({ area, parts: split.rows }), { flag: 'wx' })
} finally { await db.close() }
'@ | node --input-type=module - (Join-Path $work 'case.json')
if ($LASTEXITCODE -ne 0) { throw '检查工程位置和销售工具，不要使用旧导出' }
Set-Location $work
python -X utf8 -m json.tool --no-ensure-ascii case.json
```

**第四周**　保持在新目录。用 Python 3.11，先练函数和列表推导式。`sum` 对同一月份的所有商品求和，`set` 检查重复。返回值只描述检查结果，不重新查账。输入格式的验证在下个月补。

#### 写入 `reconcile.py`

~~~python
def reconcile(area, parts):
    if not parts or len({row["label"] for row in parts}) != len(parts):
        return "CHECK_PRODUCTS"
    for row in [area, *parts]:
        if row["dec"] - row["oct"] != row["delta"]:
            return "CHECK_DELTA"
    for month in ("oct", "nov", "dec"):
        if sum(row[month] for row in parts) != area[month]:
            return "CHECK_TOTAL"
    return "MATCH"


if __name__ == "__main__":
    import json
    from pathlib import Path

    case = json.loads(Path("case.json").read_text(encoding="utf-8"))
    print(reconcile(**case))
~~~

把 `case` 想成 TS 对象，`reconcile(**case)` 相当于按字段名传入 `area` 和 `parts`。`[area, *parts]` 将一条区域记录和多条商品记录排在一起，逐条核算变化量。`if __name__ == "__main__"` 让下面的读文件代码只在直接运行时执行，FastAPI 导入这个函数时不会读本地样本。

运行 `python reconcile.py`，预期 `MATCH`。用临时命令在内存改坏 11 月的一个数字。11 月不影响首尾差额，仍要返回 `CHECK_TOTAL`。

```powershell
python -c "import json,reconcile; c=json.load(open('case.json',encoding='utf-8')); c['parts'][0]['nov']+=1; print(reconcile.reconcile(**c))"
```

## 第 5 个月 · 让另一个系统调用

**第一周**　继续使用含 `case.json` 的实验目录。用独立虚拟环境安装本练习的依赖。以下为验证过的一组直接依赖，首次安装需要网络或本地缓存。PowerShell 命令使用 Windows 路径。

```powershell
python -m venv .venv
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install fastapi==0.170.9 httpx==0.28.1 uvicorn==0.58.0
if ($LASTEXITCODE -ne 0) { throw '请核对 Python 版本、依赖源和网络' }
```

**第二周**　先写接口约定。请求体缺字段、含额外字段或把金额写成字符串时交还调用方修正。数据格式正确但业务不平时返回 409。示例只处理虚构华东样本，固定检查商品集合。没有真实鉴权、上传权限或租户隔离，服务仅绑定本机，不接企业数据。

#### 写入 `api.py`

~~~python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from reconcile import reconcile


class StrictModel(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")


class Amount(StrictModel):
    label: str = Field(min_length=1)
    oct: int = Field(ge=0)
    nov: int = Field(ge=0)
    dec: int = Field(ge=0)
    delta: int


class Check(StrictModel):
    area: Amount
    parts: list[Amount] = Field(min_length=1)


app = FastAPI()


@app.post("/check")
def check(data: Check):
    if data.area.label != "华东" or {p.label for p in data.parts} != {"文具", "箱包"}:
        raise HTTPException(409, "CHECK_SCOPE")
    result = reconcile(**data.model_dump())
    if result != "MATCH":
        raise HTTPException(409, result)
    return {"status": result}
~~~

**第三周**　用 HTTPX 的 `ASGITransport` 在进程内检查接口，无需启动端口。每个测试重新读一份输入。`async def` 声明异步函数，`await` 等待 HTTP 结果，`async with` 在请求结束后关闭客户端。先预测改了商品金额但没改变化量时，哪道检查会先失败。

#### 写入 `test_api.py`

~~~python
import json
import unittest
from pathlib import Path

import httpx
from api import app


class Contract(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.data = json.loads(Path("case.json").read_text(encoding="utf-8"))

    async def verify(self, code, detail=None):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://local") as client:
            response = await client.post("/check", json=self.data)
        self.assertEqual(response.status_code, code)
        if detail:
            self.assertEqual(response.json()["detail"], detail)
        if code == 200:
            self.assertEqual(response.json(), {"status": "MATCH"})

    async def test_match(self):
        await self.verify(200)

    async def test_delta(self):
        self.data["parts"][0]["dec"] += 1
        await self.verify(409, "CHECK_DELTA")

    async def test_total(self):
        self.data["parts"][0]["nov"] += 1
        await self.verify(409, "CHECK_TOTAL")

    async def test_schema(self):
        self.data["area"]["dec"] = "800"
        await self.verify(422)

    async def test_scope(self):
        self.data["area"]["label"] = "华南"
        await self.verify(409, "CHECK_SCOPE")

    async def test_duplicate(self):
        self.data["parts"].append(self.data["parts"][0])
        await self.verify(409, "CHECK_PRODUCTS")
~~~

**第四周**　运行 `& $py -m unittest -v test_api`，应有 6 项通过。然后用 `& $py -m uvicorn api:app --host 127.0.0.1 --port 8811` 启动本地服务。另开 PowerShell，进入同一实验目录，验证 Node 24 调用真实 HTTP 端口。

#### 写入 `client.mjs`

~~~js
import { readFile } from 'node:fs/promises'

const payload = JSON.parse(await readFile('case.json', 'utf8'))
if (process.argv[2] === 'mismatch') payload.parts[0].nov += 1
try {
  const response = await fetch('http://127.0.0.1:8811/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(3000),
  })
  if (!response.ok || (await response.json()).status !== 'MATCH')
    throw new Error('CHECK_FAILED')
  console.log('MATCH')
}
catch {
  console.error('暂停导出，转人工复核')
  process.exitCode = 1
}
~~~

1. `node client.mjs` 应输出 `MATCH`，只能说明样本内部一致。
2. `node client.mjs mismatch` 应暂停导出，退出码为 1。看服务端的 409，记录由业务方查哪份原表。
3. 在服务端窗口按 Ctrl+C，再运行 `node client.mjs`。同样要暂停，此时由研发排查连通性。重启后复测第 1 步。

**部署评审练习**　假设客户要求迁到内网 Linux 和 Docker。用下表做一次部署前评审，在有授权的测试环境按实际情况补命令和结果。没有环境时保留“未演练”。

| 核查点 | 先问谁 | 现场验收 |
|---|---|---|
| 依赖与镜像 | 运维确认镜像源、Python 版本和离线依赖包 | 在新环境中按锁定版本安装，六项契约通过。镜像不打入客户数据和凭据 |
| 接口与网络 | 平台方给出服务地址、调用身份和超时预算 | 从调用方发起测试。不同容器的 127.0.0.1 各指向自己，核对服务名和端口 |
| 数据边界 | 数据负责人确认批次、最少字段与日志保留 | 演示错误输入被拒绝。日志只记录请求号、耗时与错误类别，不留报表原文 |
| 停用与回滚 | 现场负责人确认谁能关闭新入口 | 模拟服务不可用，切回手工核对，用旧版本复测并记录恢复时间 |

**交付边界**　这里的客户端只打印决策，不会发布或删除报表。两个系统若同时取错月份也可能完全对平。正式接入前还需约定数据批次、来源、币种、鉴权、审计、超时和负责人。输出里不包含用户身份，不能用这个接口证明已实现真实授权。

## 第 6 个月 · 用一次试用检验项目价值

**第一周**　请授权范围内的业务人员选一个真实且可撤回的小任务。没有条件时用虚构样本演练，保留模拟标记。先观察原流程，将查数、复核、返工和等待时间分开。确认定时 SQL 或固定规则能否直接解决问题。

**第二周**　用相同样本并行走原流程与新流程，先只读。单列错账、无权访问、缺数据与服务异常。选一项错误重放给负责人，请对方独立指出何时停止、如何找回原始报表。参考[成本演练](../week-08/README.md#fde)，未知项保留空白。

**第三周**　把一个可复用改动送回产品团队。例如通用的校验失败提示和按错误码定位流程可复用，商品目录、月度口径与租户认证由各系统适配。用以下模板做一次交接，若只在本地演练就自行扮演第二位验收人。

| 谁做决定 | 证据 | 继续条件 | 暂停与回退 | 下一次复测 |
|---|---|---|---|---|
| 分析员 | 原表与核对结果 | 三个月金额一致，口径已核实 | 差异退回原表人工核对 | 填日期与负责人 |
| 集成开发 | 请求状态与失败分类 | 契约和故障测试均通过 | 接口异常暂时停用新流程 | 填版本与环境 |
| 业务主管 | 实测工时、返工与维护成本 | 指标和预算达到试用前约定 | 不扩大试点，保留旧流程 | 填未测风险 |

**第四周选做 · 第三个场景，采购审批**　只有前两个案例已能讲清才动手。用一小时改编[第四周工单审批](../week-04/README.md#d22)，不要接真实下单系统。第一步用以下小模型验证规则，再评估哪些状态需要数据库保存。假设提单人和审批人分离，修改金额后版本递增，模型只能生成草稿。练习只生成内部审批记录。

#### 写入 `purchase.py`

~~~python
def approve(draft, actor, expected, ledger):
    if actor != "reviewer" or actor == draft["owner"]:
        raise PermissionError("DENIED")
    if expected != draft["version"] or draft["state"] != "pending":
        raise ValueError("STALE")
    key = (draft["id"], expected)
    return ledger.setdefault(key, {"amount": draft["amount"], "by": actor})


if __name__ == "__main__":
    draft = dict(id="P1", owner="buyer", amount=300, version=2, state="pending")
    ledger = {}
    for actor, version, error in [("buyer", 2, "DENIED"), ("reviewer", 1, "STALE")]:
        try:
            approve(draft, actor, version, ledger)
        except (PermissionError, ValueError) as exc:
            assert str(exc) == error
        else:
            raise AssertionError("unexpected approval")
    assert not ledger
    first = approve(draft, "reviewer", 2, ledger)
    assert approve(draft, "reviewer", 2, ledger) is first
    assert len(ledger) == 1
    print("PURCHASE PASS")
~~~

在普通 Python 模式执行 `python purchase.py`，预期 `PURCHASE PASS`。再把状态改成驳回，预期确认失败。字典只覆盖同进程、同版本重放，不能证明持久性、跨版本唯一或并发安全。画出正式系统的事务边界，给版本冲突和提交后丢响应各写一条集成验收。完成后把真实做过的部分和待验证项分别记入 [NEXT](../week-13/README.md#d85)。

**第 7～12 个月**　争取跟进一次真实需求从访谈、接口联调到试用与验收。再用第二个场景检验是否有能力把重复代码或规则提取到公共产品中。按[职业规划](../../career-plan-2027.md)复盘下一步。
