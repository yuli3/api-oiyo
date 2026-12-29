# MCP 도구 호출 측정 (큐 #7)

도구 목록 작업(#215·#216)은 바꾸지 않았습니다. `tools/call` 462개(계산·안내 456개, lite 전용 2개, 국세청 전달 4개)를 실제 Worker 진입점으로 로컬에서 반복 호출했습니다. 운영 코드·계산식·요율은 바꾸지 않았습니다.

| 측정 | 프로토콜 | 준비 / 본 측정 (도구당) | 도구별 중앙값의 중앙값 ms | 가장 높은 중앙값 ms | 가장 높은 p95 ms | 도구별 요약 표 |
|---|---|---|---:|---:|---:|---|
| 첫 측정 | 2026-07-28 | 5 / 50 | 0.146 | 0.878 | 1.568 | [표](mcp-call-baseline.md) |
| 같은 코드 재측정 | 2026-07-28 | 5 / 50 | 0.146 | 0.887 | 1.680 | [표](mcp-call-repeat.md) |
| 구형 프로토콜 | 2025-06-18 | 5 / 50 | 0.109 | 0.810 | 2.693 | [표](mcp-call-legacy.md) |

위 표의 가장 높은 중앙값과 p95는 서로 다른 도구일 수 있습니다. `baseline`과 `repeat`는 같은 코드이며, 고치기 전후 비교가 아닙니다. 기준 커밋은 `78538a2`(도구 버전 1.147.0)입니다. 총 본 측정은 69,300회이며, 준비 호출까지 합치면 76,230회입니다.

재측정에서 경과 시간 중앙값이 가장 높은 도구 10개입니다(중앙값 내림차순). 각 측정의 전체 도구별 중앙값·p95는 위 표의 문서에 남겼습니다.

| 도구 | 중앙값 ms | p95 ms | 응답 바이트 |
|---|---:|---:|---:|
| build_ai_company_blueprint | 0.887 | 1.127 | 49,342 |
| draft_kr_property_contract | 0.809 | 1.179 | 19,489 |
| plan_kr_baby_first_year | 0.678 | 1.061 | 17,887 |
| start_kr_law_intake | 0.573 | 0.937 | 13,976 |
| get_kr_tax_brief | 0.510 | 0.677 | 10,407 |
| get_kr_business_tax_calendar | 0.444 | 0.787 | 24,036 |
| plan_shop_ai_adoption | 0.393 | 0.497 | 15,903 |
| search_kr_statutes | 0.351 | 0.639 | 3,395 |
| calculate_kr_year_end_settlement | 0.346 | 0.649 | 4,476 |
| plan_kr_after_death_tasks | 0.337 | 0.492 | 16,734 |

첫 측정의 p95 1위는 `calculate_de_riester_ruerup`(1.568ms), 재측정의 1위는 `get_us_tax_calendar`(1.680ms)로 바뀌었습니다. 중앙값이 가장 높은 설계도 도구는 큰 문서·표·SQL 응답을 만듭니다. 이번 대표 입력에서는 결과를 그대로 유지하는 최적화를 할 만큼 뚜렷한 병목을 확인하지 못해 운영 코드는 고치지 않았습니다. 원인을 단정하거나 Node 수치를 Cloudflare의 10ms 한도와 직접 비교하지 않습니다.

측정 구간은 요청 생성부터 `worker.fetch`와 응답 본문 읽기까지입니다. Node 프로세스 CPU 중앙값·p95도 각 전체 표에 있습니다. 이는 Cloudflare의 요청 CPU와 다르고, GC·Node의 다른 스레드 작업이 섞일 수 있습니다. 준비 호출 뒤의 값이므로 모듈 로드와 새 격리 공간의 첫 요청 비용은 알 수 없습니다. 각 도구의 대표 입력 한 가지를 사용해, 최대 입력·모든 모드·모든 프로필에서의 비용을 보장하지 않습니다. 사용량 기록과 요청 제한 바인딩은 없습니다. 국세청 4개는 고정 빈 응답을 돌려주는 가짜 서비스 바인딩으로 본체의 전달·영수증 비용만 재며, 별도 Worker와 실제 국세청 조회 비용은 알 수 없습니다.

모든 호출은 HTTP·JSON-RPC·도구 오류가 없는지 확인했습니다. 같은 측정 안의 모든 응답과 첫 측정/재측정 사이의 462개 응답은 SHA-256이 같았습니다. 입력·본문 해시·개별 시간 표본을 담은 측정 JSON 3개는 PR에서 뺐습니다. 위 요약 표는 기존 측정값을 그대로 옮겼으며, 새로 측정한 값이 아닙니다. 다시 실행하면 JSON도 로컬에 생기지만 Git에서는 제외합니다. 기존 시험의 대표 입력 456개는 값과 순서를 바꾸지 않고 [공유 파일](../../scripts/fixtures/mcp-call.mjs)로 옮겼습니다. 도구가 추가됐는데 대표 입력이 없으면 측정은 실패합니다.

다시 재려면 저장소 루트에서 아래처럼 실행합니다. 결과 파일을 보존하려면 `--output`에 새 이름을 줍니다. `docs/benchmarks/mcp-call*.json`은 `.gitignore`로 제외하며, 공유할 숫자는 Markdown 요약 표에 남깁니다.

```sh
/Volumes/Samsung9100Pro1TB/coding/_codex-queue/heavy-slot.sh node scripts/benchmark-mcp-call.mjs --output docs/benchmarks/mcp-call-new
/Volumes/Samsung9100Pro1TB/coding/_codex-queue/heavy-slot.sh node scripts/benchmark-mcp-call.mjs --era 2025-06-18 --output docs/benchmarks/mcp-call-new-legacy
```

`--samples 100 --warmup 10`으로 횟수를 바꾸거나 `--filter build_ai_company_blueprint`로 한 도구를 좁혀 재볼 수 있습니다. 필터 없이 실행한 결과만 전체 도구 표로 취급합니다. 실제 외부 HTTP 호출은 막고, 오류나 반복 응답 차이가 생기면 표를 저장하기 전에 실패합니다.

검사: `node --test test/mcp-call-benchmark.test.mjs test/mcp.test.mjs`(heavy-slot 사용), 482개 통과. 기존 REST/MCP 응답 비교도 포함합니다. 전체 시험·운영 Cloudflare CPU 측정·배포는 못 돌림. 커밋·push·PR·큐 상태 변경은 바깥 runner가 맡습니다.
