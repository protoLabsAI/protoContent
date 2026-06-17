---
"@protolabsai/ui": patch
---

RadioCardGroup treats an explicit empty `name=""` the same as omitted (falls back to the generated id), so an empty string can't silently break radio grouping.
