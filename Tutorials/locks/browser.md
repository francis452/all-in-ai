# 依赖锁定附录 · browser

对应第 7 周起的 `labs/browser/package-lock.json`。这是 npm 生成的完整依赖树，供 [Markdown 工程生成器](../from-markdown.mjs) 读取，无需手抄。手写路线可运行 `npm install` 自行生成。

~~~json
{
  "name": "opsmind-browser",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "opsmind-browser",
      "dependencies": {
        "playwright-core": "1.66.1"
      }
    },
    "node_modules/playwright-core": {
      "version": "1.66.1",
      "resolved": "https://registry.npmjs.org/playwright-core/-/playwright-core-1.66.1.tgz",
      "integrity": "sha512-lP5efAl+gYWinAxY57w9Nmrx84KG5xTxwNkMp+wygEFVXHLLjSIoVqRqW0DgJlLcTdr4qOKjyiyMb3tLHxJBAg==",
      "license": "Apache-2.0",
      "bin": {
        "playwright-core": "cli.js"
      },
      "engines": {
        "node": ">=20"
      }
    }
  }
}
~~~
