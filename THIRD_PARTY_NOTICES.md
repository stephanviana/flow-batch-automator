# Third-party notices

## Flow MCP design reference

`packages/flow-mcp` is an independent implementation informed by the dedicated
Chrome/CDP architecture and Flow UI selectors documented in
[`GTAI-1/flow-mcp`](https://github.com/GTAI-1/flow-mcp), inspected at commit
`770e00181390e6a41393be6a185e49e9987fc9c6`.
No source files from `GTAI-1/flow-mcp` are vendored or copied into this repository.
The upstream manifest declares ISC but that revision has no standalone license
file; this reference does not assert a license grant for other upstream code.

## FlowKit RPC wire layouts

`packages/flow-mcp/src/executor/rpc-media.ts` retains read-only request layouts adapted from
[`crisng95/flowkit`, `agent/services/flow_batch.py`](https://github.com/crisng95/flowkit/blob/main/agent/services/flow_batch.py),
consulted on 2026-11-27. The authentication and CAPTCHA bypass scripts from that
project are not incorporated. The upstream code is distributed under this license:

MIT License

Copyright (c) 2026 tuannguyenhoangit-droid

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
