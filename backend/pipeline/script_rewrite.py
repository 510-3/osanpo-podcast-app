import os
import json
import re
import anthropic


SYSTEM_PROMPT = """あなたは日本語ポッドキャストの台本編集者です。
与えられた話者ラベル付きの書き起こしを、3〜5分で読める魅力的なポッドキャスト台本に再構成してください。

重要なルール：
- 各話者の口癖、テンション、話し方のクセを最大限保持する
- 書き起こしにない事実は絶対に作らない。内容を省く場合は完全に削除する
- 自然な会話の流れ・テンポになるよう構成する
- 冗長な繰り返しは整理するが、ユニークな表現は残す
- 出力はJSON配列のみ（説明文不要）: [{"speaker": "SPEAKER_A", "line": "..."}, ...]
- SPEAKER_AとSPEAKER_Bは必ず区別する"""


def rewrite_script(labeled_segments: list[dict]) -> list[dict]:
    """Use Claude to rewrite transcript as an engaging podcast script."""
    client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

    transcript_text = "\n".join(
        f"[{seg['speaker']}] {seg['text']}"
        for seg in labeled_segments
    )

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=SYSTEM_PROMPT,
        messages=[
            {"role": "user", "content": f"以下の書き起こしをポッドキャスト台本に再構成してください：\n\n{transcript_text}"}
        ]
    )

    content = message.content[0].text.strip()
    json_match = re.search(r'\[.*\]', content, re.DOTALL)
    if json_match:
        content = json_match.group(0)

    script = json.loads(content)
    return [{"speaker": item["speaker"], "line": item["line"]} for item in script]
