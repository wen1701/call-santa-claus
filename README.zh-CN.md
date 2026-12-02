# Call Santa Claus

[English](README.md) · **简体中文**

[![Agora Conversational AI](https://img.shields.io/badge/Agora-Conversational%20AI-00B4E5)](https://docs.agora.io/en/ai/build/managed-mode?utm_source=santa-readme)

我做了个网页版的圣诞老人电话。基于 Agora Conversational AI。如果想接入视频，可以用 Heygen 的 LiveAvatar。

[在线体验](https://callsantaclaus.app) · [浏览 Agora Recipes](https://recipes.agora.io/recipes/call-santa-claus?utm_source=santa-readme) · [通话实现指南](docs/ai/RECIPE.zh-CN.md)

<table>
  <thead>
    <tr>
      <th width="50%">视频通话</th>
      <th width="50%">语音通话</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><img src="docs/images/call-santa-claus.png" alt="手机上的 Santa 视频通话，画面有计时、静音和挂断按钮" width="300" /></td>
      <td align="center"><img src="docs/images/santa-voice-call.webp" alt="接通后的 Santa 语音通话，画面有静态头像、计时、静音和挂断按钮" width="300" /></td>
    </tr>
  </tbody>
</table>

## 1. 配置账号

1. 从 [Agora 官网](https://www.agora.io/en/?utm_source=santa-readme)注册，然后到 [Agora Console](https://console.agora.io/?utm_source=santa-readme)创建或选择一个已启用 Conversational AI 的项目，打开 **Home → Manage credentials**，复制该项目的 **App ID** 和 **Primary certificate**。本示例通过 Agora 托管模式使用 Deepgram 和 OpenAI，无需单独申请这两家的 API 密钥。可用模型以 Agora 项目权限为准。[项目凭证说明](https://docs.agora.io/en/introduction/console-setup?utm_source=santa-readme) · [托管模式说明](https://docs.agora.io/en/ai/build/managed-mode?utm_source=santa-readme)
2. 创建一个具有语音合成权限的 [ElevenLabs API key](https://elevenlabs.io/app/developers/api-keys)，再从[音色库](https://elevenlabs.io/app/voice-library)复制一个你的账号有权使用的音色 ID。先把这个 ID 填到 `SANTA_VOICE_ID`。

## 2. 本地运行

```sh
git clone https://github.com/zicojiao/call-santa-claus.git
cd call-santa-claus
npm ci
cp .env.example .dev.vars
openssl rand -hex 32
```

打开 `.dev.vars`，填入上一步取得的凭证和音色 ID。将 `openssl` 生成的随机值填入 `SESSION_SECRET`。不要把 `.dev.vars` 提交到 Git。

```dotenv
AGORA_APP_ID="your-agora-app-id"
AGORA_APP_CERTIFICATE="your-agora-app-certificate"
SESSION_SECRET="your-generated-random-value"
ELEVENLABS_API_KEY="your-elevenlabs-api-key"
SANTA_VOICE_ID="your-santa-voice-id"
```

```sh
npm run dev
```

打开 [http://127.0.0.1:5178](http://127.0.0.1:5178)，打开 **Santa** 的通话准备页，点击 **Start the call**。如果已启用视频，先选 **Voice**。按提示允许麦克风访问。试着说一句 “I'd like a train for Christmas.”，听听圣诞老人怎么回答。再试试能否在他说话时打断他，最后挂断。

想试其他角色，可分别为艾莎公主（Princess Elsa）、Mrs. Claus 和 Comet 配置 `ELSA_VOICE_ID`、`MRS_VOICE_ID` 和 `COMET_VOICE_ID`，然后重启开发服务。

接通后听不到声音时，检查浏览器是否允许播放音频，以及 Agora 项目的托管模型权限、ElevenLabs 的音色访问权限和剩余额度。

## 3. 视频功能

语音跑通后，到 [LiveAvatar](https://app.liveavatar.com/)创建 API 密钥，确认账号有可用额度，再复制一个该账号可用的实时数字人 ID。将下面三项加入 `.dev.vars`，保留前面配置的 ElevenLabs 密钥和 Santa 音色 ID，再重启开发服务。

```dotenv
LIVEAVATAR_API_KEY="your-liveavatar-api-key"
SANTA_AVATAR_ID="your-liveavatar-id"
SANTA_VIDEO_ENABLED="true"
```

在通话准备页选择 **Video**，点击 **Start video call**。确认数字人画面能动，也能听见圣诞老人的声音。视频模式使用 ElevenLabs 合成 24 kHz 音频，供 LiveAvatar 驱动数字人。[Agora LiveAvatar 接入文档（Platform Preview）](https://docs.agora.io/en/ai/platform/models/avatar/heygen?utm_source=santa-readme)

## 自定义角色或通话流程

- [agora.ts](src/server/agora.ts) 配置语音识别、语言模型和语音合成。想调整圣诞老人的说话方式和开场白，可以修改 [character-conversation.ts](src/server/character-conversation.ts) ，也可以在服务端设置 `SANTA_SYSTEM_PROMPT` 和 `SANTA_GREETING`。
- [VoiceCall.tsx](src/components/VoiceCall.tsx) 负责采集麦克风音频、播放 Agora 音视频并处理通话转写。转写用于判断发言轮次，通话界面不显示字幕。视频通话可开启摄像头预览，画面只在本机显示。
- [family.ts](src/server/family.ts) 通过 Cloudflare Durable Object 记录通话时长，并在挂断或心跳超时后结束会话。[avatar.ts](src/server/avatar.ts) 接入独立的数字人媒体流。

要部署自己的实例，在 [site.json](src/lib/site.json) 填自己的站点地址，在 [wrangler.jsonc](wrangler.jsonc) 配置 Cloudflare 账号和 Worker，再用 Wrangler secrets 写入服务端凭证。变量和已有部署的迁移说明见[配置文档](docs/configuration.zh-CN.md)。

## 相关链接

[Agora 官网](https://www.agora.io/) · [LiveAvatar](https://www.liveavatar.com/) · [LINUX DO 社区](https://linux.do/)

## 许可证

代码采用 [MIT 许可证](LICENSE)。
