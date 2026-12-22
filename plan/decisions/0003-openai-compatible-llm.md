# OpenAI-compatible LLM, OpenCode Go default

Status: accepted · Date: 2026-12-22

## Decision
`fetch` to `$LLM_BASE_URL/chat/completions`. Env: `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_HEADERS` (JSON), `LLM_SESSION_HEADER`. Default OpenCode Go: base `https://opencode.ai/inference/go/openai/v1`, model `deepseek-v4.1-flash`, session header `x-opencode-session`, plus a non-generic `User-Agent` (it rejects generic ones). Config headers override defaults. Swapping provider is env only.
