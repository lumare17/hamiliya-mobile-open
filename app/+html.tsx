import type { PropsWithChildren } from "react";
import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from "expo-router/html";
import { GoldSymbol } from "../src/ui/GoldSymbol";
import { LAUNCH_DURATION_MS } from "../src/domain/launch";
export default function HTML({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } =
    useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="ru">
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
        />
        <meta name="theme-color" content="#F7F7F4" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Хамилия Open" />
        <meta
          name="description"
          content="Открытая версия приложения Хамилия с примерами материалов."
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link
          rel="apple-touch-icon"
          href="/icons/apple-touch-icon-v001.png"
          sizes="180x180"
        />
        <title>Хамилия Open</title>
        <link rel="preload" as="image" href="/launch-symbol.png" />
        <style
          dangerouslySetInnerHTML={{
            __html: `html{-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;overscroll-behavior:none}html,body,#root{min-height:100dvh;background:#F7F7F4;color-scheme:light}button,[role=button],a{touch-action:manipulation}button,[role=button]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,select{font-size:16px}*:focus-visible{outline:2px solid #294B53;outline-offset:3px}
            #hamiliya-launch{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#F7F7F4;color:#252D30;font-family:system-ui,sans-serif}
            #hamiliya-launch .symbol{position:relative;display:flex;align-items:center;justify-content:center;width:160px;height:160px}
            #hamiliya-launch .mark{position:relative;width:112px;height:112px}
            #hamiliya-launch .mark-light{position:absolute;width:112px;height:112px;opacity:0;animation:mark-light2200 ${LAUNCH_DURATION_MS}ms cubic-bezier(.77,0,.175,1) both}
            @keyframes mark-light2200{0%{opacity:0}45%{opacity:1}100%{opacity:0}}
            #hamiliya-launch .name{margin-top:27px;font-size:21px;letter-spacing:5px}
            #hamiliya-launch .retry{position:relative;margin:24px 24px 0;max-width:320px;text-align:center;font-size:14px;line-height:22px}
            #hamiliya-launch button{display:block;margin:14px auto 0;padding:12px 20px;border:1px solid #DFE3E3;border-radius:8px;background:white;color:#252D30;font-size:16px;cursor:pointer}
            @media(prefers-reduced-motion:reduce){#hamiliya-launch .mark-light{animation:none;opacity:0}}`,
          }}
        />
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        <div
          id="hamiliya-launch"
          role="status"
          aria-label="Загрузка приложения Хамилия Open"
        >
          <div className="symbol">
            <div className="mark" aria-hidden="true">
              <GoldSymbol size={112} instanceId="launchBase" />
            </div>
            <div className="mark-light" aria-hidden="true">
              <GoldSymbol size={112} light instanceId="launchLight" />
            </div>
          </div>
          <div className="name">HAMILIYA</div>
          <div id="launch-recovery" className="retry" hidden>
            Загрузка занимает больше времени. Проверьте подключение к интернету.
            <button id="launch-retry" type="button">
              Повторить загрузку
            </button>
          </div>
        </div>
        <script src="/launch-watchdog.js" />
        <noscript>
          <style>{`#hamiliya-launch{display:none}`}</style>Для работы приложения
          включите JavaScript.
        </noscript>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
