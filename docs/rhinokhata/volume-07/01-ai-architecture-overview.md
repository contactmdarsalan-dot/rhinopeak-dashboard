# Chapter 01: AI Architecture Overview

> **Volume 7:** AI Engine Specification  
> **Chapter:** 01 of 12  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. AI Subsystems

RhinoKhata AI is composed of three major subsystems:

```
┌─────────────────────────────────────────────────────────────┐
│                    AI ENGINE GATEWAY                          │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │  Voice Assistant  │  │  Smart Bill       │                 │
│  │  · STT/TTS        │  │  Scanner          │                 │
│  │  · Intent Parser  │  │  · OCR Pipeline   │                 │
│  │  · Slot Filler    │  │  · LLM Parsing    │                 │
│  │  · Safe Executor  │  │  · Validation     │                 │
│  └──────────────────┘  └──────────────────┘                  │
│                                                              │
│  ┌──────────────────────────────────────────────────┐       │
│  │  Shared AI Infrastructure                         │       │
│  │  · LLM Router (OpenAI / local fallback)           │       │
│  │  · Prompt Template Registry                       │       │
│  │  · Confidence Scorer                              │       │
│  │  · Cost Tracker                                   │       │
│  └──────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### 1.1 Voice Assistant

Handles natural language voice commands for hands-free operation:
- Input: Audio → STT → Text → Intent + Slots → Execute
- Output: Confirmation / Result → TTS → Audio

### 1.2 Smart Bill Scanner

Processes bill/receipt images to extract structured data:
- Input: Image → OCR → Raw Text → LLM → Structured JSON → Validation → Record

### 1.3 Shared Infrastructure

- **LLM Router**: Primary + fallback provider abstraction
- **Prompt Registry**: Version-controlled prompt templates with schema
- **Confidence Scorer**: Per-field confidence with configurable thresholds
- **Cost Tracker**: Token usage and cost per workspace

---

## 2. Architecture Pattern

All AI features follow a **detect → parse → validate → execute → confirm** pipeline:

```
User Input (Voice / Image)
    │
    ▼
┌─────────────┐
│   Detect    │  ──  Input classification, language detection
└──────┬──────┘
       ▼
┌─────────────┐
│   Parse     │  ──  Intent extraction, slot filling, OCR
└──────┬──────┘
       ▼
┌─────────────┐
│  Validate   │  ──  Business rule validation, confidence check
└──────┬──────┘
       ▼
┌─────────────┐
│  Execute    │  ──  API call, record creation, state change
└──────┬──────┘
       ▼
┌─────────────┐
│  Confirm    │  ──  User confirmation, audit log, response
└─────────────┘
```

---

## 3. Technology Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| STT | Whisper (local) / Google Speech | Speech to text |
| TTS | gTTS / ElevenLabs | Text to speech |
| Intent Parser | Deterministic (Rasa NLU) + LLM fallback | Command understanding |
| OCR | Google Vision (primary) / Tesseract (fallback) | Bill text extraction |
| LLM | OpenAI GPT-4o / Gemini 2.5 | Structured data extraction |
| Vector Store | pgvector | Prompt template similarity |
| Queue | Celery + Redis | Async processing |
| Cache | Redis | Response caching, rate limiting |

---

## 4. Deterministic vs LLM Strategy

All AI features use a **deterministic-first, LLM-fallback** strategy:

```
User Input
    │
    ▼
┌──────────────────┐
│ Deterministic     │
│ Parser            │
│                   │
│ Confidence ≥ 0.9? │─── Yes ──▶ Execute
│                   │
└────────┬─────────┘
         │ No
         ▼
┌──────────────────┐
│ LLM Extractor    │
│                   │
│ Confidence ≥ 0.7? │─── Yes ──▶ Execute (flag for review)
│                   │
└────────┬─────────┘
         │ No
         ▼
    Request Manual Input
```

---

*End of Chapter 01: AI Architecture Overview*
