# パイロット無線の音声設定

## 声と台本

OpenAI Sound の生成履歴で 2026-12-26 11:55 UTC の「The same lone pilot continues her flight log with a fresh reading…」を探す。120秒の録音で、44.55秒から radio0、86.80秒から ark0、103.70秒から ending0。元の録音に付属する署名済みの継続データを Sound の extend_audio に渡す。継続データは非公開で保管する。別の声を選ぶ必要はない。

今回の35件は同じ原音から独立して56秒と58秒に分けて生成。英語、transcript モード、シードとサンプリングは既定値。各行は js/app/lines.js の英語に終止符を補う。1行の枠は28文字以下なら2.9秒、29〜37文字なら3.5秒、それ以上なら4.4秒。枠の先頭0.35秒と末尾0.42秒を空ける。生成指示は次の通り。

> The same lone pilot continues her flight log, returning to the concise in-flight callouts of the Ark approach. Same solo voice and dry intimate studio recording. Calm focused urgency, clear brisk tactical delivery. Separate self-contained calls, clean silent gaps, no effects or music.

## 切り出しと無線加工

発話間の静かな位置で分割する。48 kHz モノラルで10 msごとのRMSが0.007を超える最初と最後の区間を探し、前100 ms、後150 msを残す。切り出した無加工のWAVを次のように変換する。出力先が存在すると停止する。

```sh
python tools/voice/master.py take.wav audio/newKey.mp3
```

- NumPy、SciPy、FFmpeg を使用。radio.txt は原音と既存無線11件の対応区間から推定した1024点のFIR係数。既存の編集プリセットそのものは未確認。プロローグとエンディングには使用しない。
- RMS 0.118、振幅上限±0.36で6回調整。冒頭10 ms、末尾20 msをフェード。MP3、48 kHz、モノラル、112 kbps。
- 再生は js/engine/audio.js の speakLine を使用。発話時のBGMゲイン目標は0.32、復帰時は1。時定数は順に0.045秒、0.32秒。通常は最大8秒待機、大型機は発話中なら省略、ボスの緊急通信は割り込み。
- 3・5・6・7面はタイトル表示開始時に冒頭無線を流す。1・2・4面は操作開始時。8面は既存の方舟通信を使う。
