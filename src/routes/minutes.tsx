import { CallLimitNotice } from "../components/CallLimitNotice";
import { MIN_CALL_SECONDS } from "../lib/call-runtime";
import { pageHead } from "../lib/seo";
import { useTranslation } from "react-i18next";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock3, Gift } from "lucide-react";
import { Heading, useFamily } from "../components/App";
import { getCharacters, timeLabel } from "../lib/model";
export const Route = createFileRoute("/minutes")({ head: () => pageHead("minutes"), component: Minutes });
function Minutes() {
  const { t, i18n } = useTranslation();
  const characters = getCharacters(t);
  const { account } = useFamily();
  return (
    <>
      <Heading
        eyebrow={t("minutes.timeForALittleWonder")}
        title={t("minutes.moreMomentsMoreMagic")}
        description={t("minutes.yourFamilysTimeWithTheNorthPole")}
      />
      <div className="minutes-hero">
        <div>
          <span className="eyebrow">{t("minutes.yourCallTime")}</span>
          <h2>
            {account ? timeLabel(account.seconds) : "—"}
            <small>{t("minutes.minutesAvailable")}</small>
          </h2>
          <p>{t("minutes.onlyConnectedCallTimeIsCounted")}</p>
        </div>
        <Clock3 size={85} strokeWidth={1} />
      </div>
      {account?.callLimit && <><CallLimitNotice limit={account.callLimit} /><p className="fine-print">{t("feedback.dailyPolicy")}</p></>}
      <section className="panel welcome-minutes">
        <Gift size={28} />
        <h2>{t("minutes.freePreviewTitle")}</h2>
        <p>{t("minutes.freePreviewBody")}</p>
        <p>{t("parents.yourBalanceBelongsToThisBrowserClearing")}</p>
        <div className="call-recovery">
          {account && account.seconds >= MIN_CALL_SECONDS && <Link className="button primary" to="/">{t("minutes.startAnotherCall")}</Link>}
          <Link to="/how-it-works">{t("footer.how")}</Link>
        </div>
      </section>
      <section className="panel history">
        <h2>{t("minutes.yourLittleMoments")}</h2>
        {account?.history.length ? (
          <ul>
            {account.history.map((h) => (
              <li key={h.id}>
                <img
                  src={characters.find((c) => c.id === h.character)?.image}
                  alt=""
                />
                <div>
                  <strong>
                    {characters.find((c) => c.id === h.character)?.name}
                  </strong>
                  <small>
                    {new Date(h.started).toLocaleDateString(i18n.language, {
                      month: "short",
                      day: "numeric",
                    })}
                  </small>
                </div>
                <span>{timeLabel(h.seconds)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-history">
            <Clock3 />
            <p>{t("minutes.yourFirstMemoryIsJustACall")}</p>
            <Link className="button secondary" to="/">{t("minutes.startAnotherCall")}</Link>
          </div>
        )}
      </section>
    </>
  );
}
