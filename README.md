# おさんぽPodcast

iPhoneの音声ファイルを入力して、AIが自動でPodcast音声を生成するWebアプリ。

## 機能

1. **文字起こし** - OpenAI Whisper APIで日本語全文書き起こし（フィラー語除去）
2. **話者分離** - pyannote.audioで話者を自動識別（1〜2名）
3. **台本生成** - Claude AIで3〜5分のPodcast台本に再構成
4. **音声合成** - OpenAI TTSで話者別の声を割り当てて音声生成
5. **MP3出力** - 友達とシェアできるPodcast音声ファイルを出力

## セットアップ

### 必要なもの

- Docker & Docker Compose
- OpenAI APIキー
- Anthropic APIキー
- （オプション）HuggingFaceトークン（話者分離の精度向上）

### 起動方法

```bash
# 1. 環境変数を設定
cp backend/.env.example backend/.env
# backend/.env を編集してAPIキーを入力

# 2. 起動
docker-compose up --build

# 3. ブラウザでアクセス
open http://localhost:3000
```

### 環境変数

| 変数名 | 必須 | 説明 |
|---|---|---|
| `OPENAI_API_KEY` | ✅ | OpenAI APIキー（Whisper + TTS用） |
| `ANTHROPIC_API_KEY` | ✅ | Anthropic APIキー（Claude用） |
| `HUGGINGFACE_TOKEN` | ⬜ | HuggingFaceトークン（pyannote話者分離用） |

## 1回あたりの費用目安（入力10分）

| API | 費用 |
|---|---|
| OpenAI Whisper | 約9円 |
| Claude Sonnet | 約3円 |
| OpenAI TTS | 約4円 |
| **合計** | **約20〜25円** |

## 技術スタック

- **バックエンド**: Python + FastAPI + Celery + Redis
- **フロントエンド**: Next.js 14 + Tailwind CSS
- **AI**: OpenAI Whisper / Claude / OpenAI TTS
- **音声処理**: pydub + ffmpeg
