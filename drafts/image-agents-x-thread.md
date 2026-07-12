---
title: "X thread: image gen/edit agents under the hood"
surface: twitter-thread
source_issue: https://github.com/protoLabsAI/protoContent/issues/453
companion_blog: drafts/image-agents-under-the-hood.md
status: draft
date: 2026-07-12
---

# X thread — image agents under the hood

> Publish note: post 7 needs the live blog URL once the companion post ships.

1/ An errored ComfyUI job reports `completed: false` forever. Our agent's poll loop only watched completion, so every OOM looked like a silent multi-minute hang. That was our top "bug" until we treated `status_str == "error"` as terminal. Fixing the plumbing between an agent and a diffusion box taught us six lessons like this one.

2/ The model must never touch image bytes as text. A 2MB image is ~700k tokens; one base64 echo kills the context. Tools return a media id plus a signed URL, and the model passes ids between tools. protoAgent grew a first-class media store for exactly this.

3/ Seeing is not using. Vision gives the model eyes on an attachment, but it can't echo base64 out of its own vision context into a tool argument. Attached images were visible and unusable until a middleware bridge saved them to the media store pre-model and told the model the ids. After the bridge: attach a photo, say "remove the background," sticker in 21s.

4/ The agent should see what it made. Tool results carry the rendered image back to the vision model as content blocks, so it looks at its own output and decides whether to iterate. That's the loop frontier image products market as "thinking," closed in one seam.

5/ Speed is a checkpoint decision, not a sampler flag. 20-step quality tier: 32s warm at 1024². 4-step distill: 10s. And a trap with receipts — applying the distill as a LoRA on a 20GB fp8 model holds two copies resident and deterministically OOMs a 48GB card at 46.9GiB. Use the pre-fused checkpoint.

6/ Style is composable, and the router is the conditional. Identity editing is a LoRA; realism is a second LoRA chained after it. The routing logic costs one docstring line ("set true when the subject is a human/portrait"), and the LLM applies it correctly from phrasing like "natural photograph."

7/ Full breakdown with the numbers table (every flow measured as a full chat turn on one A6000) is on the blog: [BLOG URL]. The gateway and the plugin are MIT: github.com/protoLabsAI/protoBanana + github.com/protoLabsAI/protobanana-plugin — installable on any protoAgent.
