# 依赖锁定附录 · pg

对应第 5 周起的 `labs/pg/package-lock.json`。这是 npm 生成的完整依赖树，供 [Markdown 工程生成器](../from-markdown.mjs) 读取，无需手抄。手写路线可运行 `npm install` 自行生成。

~~~json
{
  "name": "opsmind-lab",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "opsmind-lab",
      "version": "1.0.0",
      "dependencies": {
        "@embedded-postgres/windows-x64": "17.12.0-beta.19",
        "postgres": "3.4.11"
      },
      "optionalDependencies": {
        "@embedded-postgres/windows-x64": "17.12.0-beta.19"
      }
    },
    "node_modules/@embedded-postgres/windows-x64": {
      "version": "17.12.0-beta.19",
      "resolved": "https://registry.npmmirror.com/@embedded-postgres/windows-x64/-/windows-x64-17.12.0-beta.19.tgz",
      "integrity": "sha512-BAbR0nRsyJZs/4wO7b5fyF3HsrhTevEo74zUr5nmFS+zX1s7MbrIOVSos0fGQoLNmpP1Ljj+Jik0B3JDz6xx9w==",
      "cpu": [
        "x64"
      ],
      "hasInstallScript": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">=16"
      }
    },
    "node_modules/postgres": {
      "version": "3.4.11",
      "resolved": "https://registry.npmmirror.com/postgres/-/postgres-3.4.11.tgz",
      "integrity": "sha512-Nq+91BoO4YpEuINyPO+Vq61gyZSqLnhYxxlmTM4yFnJNljC8awbwLlIfUyWlLFLb05Vkx3pPfv6FSvCu/CA2CA==",
      "license": "Unlicense",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "type": "individual",
        "url": "https://github.com/sponsors/porsager"
      }
    }
  }
}
~~~
