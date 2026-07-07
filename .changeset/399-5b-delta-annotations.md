---
"@protolabsai/payload": patch
---

Lab board: add per-cell gate-aware delta annotations, and re-enable the quality-vs-VRAM scatter (#394.3) now that the HF dataset carries `vram_gb` per row (protoLab#14). The feed reads `vram_gb` off each artifact's first row (constant per model+quant slug); the /lab page plots claw-eval score against published weight-file size, dropping models still missing the field.
