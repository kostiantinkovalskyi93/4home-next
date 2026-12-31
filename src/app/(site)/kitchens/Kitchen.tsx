"use client";
import { SiteArrow } from "@/components/ui/SiteArrow";
import Image from "next/image";
import Link from "next/link";
import { useState, useRef } from "react";
import { plans, options } from "./planning";
import { flow, parts, questions, textures } from "./content";
import "./kitchens.css";

type Project = { slug: string; title: string; alt: string; image: string };
const number = (i: number) => String(i + 1).padStart(2, "0");
function Controls({
  move,
  label,
}: {
  move: (n: number) => void;
  label: string;
}) {
  return (
    <div className="arrows">
      {[-1, 1].map((n) => (
        <button
          key={n}
          className="round"
          aria-label={(n === 1 ? "Далі · " : "Назад · ") + label}
          onClick={() => move(n)}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d={
                n === 1
                  ? "M3 12H21M14 5L21 12L14 19"
                  : "M21 12H3M10 5L3 12L10 19"
              }
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
function Estimate({
  project,
  query = "",
  children,
}: {
  project?: Project;
  query?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      className="btn"
      data-estimate="page"
      href={`/contacts?from=${project ? "portfolio/" + encodeURIComponent(project.slug) : "kitchens"}${query}#lead-form`}
    >
      {children}
      <svg
        aria-hidden="true"
        width="18"
        height="20"
        viewBox="0 0 18 20"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
      >
        <path d="M0.5 10H17.5 M14 6.5L17.5 10L14 13.5" />
      </svg>
    </Link>
  );
}
function Planning({ example }: { example?: Project }) {
  const [choice, set] = useState(1),
    [extras, select] = useState<number[]>([]);
  return (
    <section id="layout">
      <small className="tag">Планування</small>
      <h2>Яка кухня підійде вам?</h2>
      <p>
        Оберіть форму кухні, щоб побачити, які розміри знадобляться для
        розрахунку.
      </p>
      <div className="plans">
        {plans.map(([title, , path], i) => (
          <button
            key={title}
            aria-pressed={choice === i}
            onClick={() => set(i)}
          >
            <svg aria-hidden viewBox="0 0 120 82">
              <g stroke="currentColor" fill="none" strokeWidth="1.25">
                <path d={path} />
                <g
                  transform={`translate(${[48, 43, 45, 60][i]} ${i === 3 ? 18 : 21})`}
                >
                  <rect x="-7" y="-5" width="14" height="10" rx="2" />
                  <circle r="1" />
                </g>
                {[0, 1, 2, 3].map((j) => (
                  <circle
                    key={j}
                    cx={[69, 66, 72, 57][i] + (j % 2) * 6}
                    cy={(i === 3 ? 53.5 : 18) + (j > 1 ? 6 : 0)}
                    r="2.3"
                  />
                ))}
                <path
                  strokeWidth=".55"
                  strokeDasharray="2 2"
                  d="M12 8V3M108 8V3M12 5H108M5 12V68M3 12H8M3 68H8"
                />
              </g>
            </svg>
            {title}
          </button>
        ))}
      </div>
      <div className="panel">
        <div aria-live="polite">
          <h3>{plans[choice][0]}</h3>
          <p>{plans[choice][1]}</p>
        </div>
        {choice === 1 && example && (
          <Link className="link" href={"/portfolio/" + example.slug}>
            Приклад кухні <SiteArrow direction="upRight" inline />
          </Link>
        )}
      </div>
      <div className="extras">
        <small>Додаткові побажання</small>
        <div id="options">
          {options.map((t, i) => (
            <button
              key={t}
              aria-pressed={extras.includes(i)}
              onClick={() =>
                select((a) =>
                  a.includes(i) ? a.filter((v) => v !== i) : [...a, i],
                )
              }
            >
              {t}
            </button>
          ))}
        </div>
        <Estimate query={"&plan=" + choice + "&extras=" + extras.join(",")}>
          Обговорити варіант
        </Estimate>
      </div>
    </section>
  );
}
export default function Kitchen({ projects }: { projects: Project[] }) {
  const list = projects.slice(0, 6);
  const [current, slide] = useState(0),
    [item, show] = useState(0),
    [active, pin] = useState(0),
    [phase, step] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const hero = list[current] ?? list[0],
    work = list[item] ?? list[0];
  const featured = projects.find((p) => p.slug === "suchasna-kutova-kukhnya");
  const glass = projects.find(
    (p) => p.slug === "kukhnya-vitrynoyu-pidsvichuvannyam",
  );
  const last =
    projects.find((p) => p.slug === "suchasna-kukhnya-steli-svitlo-siriy") ??
    list.at(-1);
  const [large, setLarge] = useState(false);
  const touch = useRef<[number, number] | null>(null);
  const target = useRef(0);
  const [pending, queue] = useState<number | null>(null);
  const [previous, remember] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  function change(delta: number) {
    const next = (target.current + delta + list.length) % list.length;
    target.current = next;
    setFailed(false);
    if (next === previous) {
      finish(next, true);
      return;
    }
    queue(next === item ? null : next);
  }
  function finish(i: number, success: boolean) {
    if (target.current !== i || !dialog.current?.open) return;
    queue(null);
    if (!success) {
      target.current = item;
      setFailed(true);
      return;
    }
    remember(item);
    show(i);
  }
  function open(i: number) {
    setLarge(false);
    if (dialog.current) dialog.current.scrollTop = 0;
    target.current = i;
    queue(null);
    remember(null);
    setFailed(false);
    show(i);
    dialog.current?.showModal();
  }
  return (
    <main className="kitchenV2">
      <section className="hero">
        <div>
          <small className="tag">4HOME / Київ та передмістя</small>
          <h1>
            Кухні на
            <br />
            замовлення
            <br />
            <span>у Києві</span>
          </h1>
          <p>
            Від заміру до монтажу. Проєктуємо кухні під ваш простір, техніку та
            звички.
          </p>
          <div className="buttons">
            <Estimate>Розрахувати вартість</Estimate>
            <Link
              className="link"
              href={hero ? "#kitchen-projects" : "/portfolio"}
            >
              Переглянути роботи <SiteArrow direction="downRight" inline />
            </Link>
          </div>
          <span className="hint">Почніть із фото або ескізу.</span>
        </div>
        {hero && (
          <div>
            <button className="photo" onClick={() => open(current)}>
              <Image
                key={hero.slug}
                src={hero.image}
                alt={hero.alt}
                width={1200}
                height={900}
                sizes="(max-width:760px) 90vw, 54vw"
                loading="eager"
                fetchPriority="high"
              />
            </button>
            <div className="rail">
              <b style={{ width: ((current + 1) * 100) / list.length + "%" }} />
            </div>
            <div className="caption">
              <span aria-live="polite">
                {number(current)} / {number(list.length - 1)}　{hero.title}
              </span>
              {list.length > 1 && (
                <Controls
                  label="кухні"
                  move={(n) => slide((current + n + list.length) % list.length)}
                />
              )}
            </div>
          </div>
        )}
      </section>
      {work && (
        <section id="kitchen-projects" className="white">
          <small className="tag">Виконані роботи</small>
          <div className="row">
            <h2>Кухні у реальних просторах.</h2>
            <Link className="link" href="/portfolio?category=kitchens">
              Усі кухні <SiteArrow direction="upRight" inline />
            </Link>
          </div>
          <div className="grid">
            {list.map((p, i) => (
              <Link
                className="card"
                key={p.slug}
                href={"/portfolio/" + p.slug}
                onClick={(e) => {
                  if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    open(i);
                  }
                }}
              >
                <span className="photo">
                  <Image
                    src={p.image}
                    alt=""
                    width={1200}
                    height={900}
                    sizes="(max-width:760px) 90vw, 50vw"
                  />
                </span>
                <span className="caption">
                  <small>{number(i)}</small>
                  <strong>{p.title}</strong>
                  <i>
                    <SiteArrow direction="upRight" />
                  </i>
                </span>
              </Link>
            ))}
          </div>
          <dialog
            className="kViewer"
            ref={dialog}
            aria-label="Перегляд кухонь"
            data-large={large}
            onClick={(e) => {
              if (e.target === e.currentTarget) e.currentTarget.close();
            }}
            onCancel={(e) => {
              if (large) {
                e.preventDefault();
                setLarge(false);
              }
            }}
            onClose={() => {
              setLarge(false);
              touch.current = null;
              queue(null);
              remember(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                change(e.key === "ArrowLeft" ? -1 : 1);
              }
            }}
          >
            <div className="kFrame">
              <div className="kBar">
                <span>4HOME　/　Кухні</span>
                <span className="kIndex">
                  {number(item)} / {number(list.length - 1)}
                </span>
                <button
                  type="button"
                  className="round"
                  aria-label={large ? "Зменшити фото" : "Збільшити фото"}
                  onClick={() => setLarge(!large)}
                >
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      d={
                        large
                          ? "M10 4V10H4M14 4V10H20M4 14H10V20M20 14H14V20"
                          : "M4 10V4H10M14 4H20V10M4 14V20H10M14 20H20V14"
                      }
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  className="round"
                  aria-label="Закрити"
                  onClick={() => dialog.current?.close()}
                >
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M5 5L19 19M19 5L5 19" />
                  </svg>
                </button>
              </div>
              <div className="kStage">
                <button
                  type="button"
                  className="kPicture"
                  aria-label={
                    large
                      ? "Повернути опис проєкту"
                      : "Переглянути фото на весь екран"
                  }
                  onClick={() => setLarge(!large)}
                  onTouchStart={(e) => {
                    touch.current =
                      e.touches.length === 1
                        ? [e.touches[0].clientX, e.touches[0].clientY]
                        : null;
                  }}
                  onTouchCancel={() => {
                    touch.current = null;
                  }}
                  onTouchEnd={(e) => {
                    const start = touch.current;
                    touch.current = null;
                    if (!start || e.touches.length || list.length < 2) return;
                    const dx = e.changedTouches[0].clientX - start[0],
                      dy = e.changedTouches[0].clientY - start[1];
                    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.4))
                      change(dx < 0 ? 1 : -1);
                  }}
                >
                  {list.map((project, i) => {
                    const activePhoto = project === work;
                    if (!activePhoto && i !== previous && i !== pending)
                      return null;
                    return (
                      <Image
                        key={project.slug}
                        className={
                          activePhoto
                            ? previous === null
                              ? "kFirst"
                              : "kIncoming"
                            : i === pending
                              ? "kPending"
                              : "kPrevious"
                        }
                        src={project.image}
                        alt={activePhoto ? project.alt : ""}
                        aria-hidden={!activePhoto}
                        width={1200}
                        height={900}
                        loading={i === pending ? "eager" : "lazy"}
                        onLoad={() => {
                          if (i === pending) finish(i, true);
                        }}
                        onError={() => {
                          if (i === pending) finish(i, false);
                        }}
                        sizes={
                          large
                            ? "100vw"
                            : "(max-width: 880px) 96vw, (max-width: 1380px) 85vw, 1200px"
                        }
                      />
                    );
                  })}
                </button>
                {failed && (
                  <span role="status" className="kFailure">
                    Не вдалося завантажити фото
                  </span>
                )}
                {list.length > 1 && <Controls label="роботи" move={change} />}
              </div>
              <div className="kInfo">
                <div>
                  <div className="kTitles">
                    {list.map((project) => (
                      <span aria-hidden="true" key={project.slug}>
                        {project.title}
                      </span>
                    ))}
                    <h3 aria-live="polite">{work.title}</h3>
                  </div>
                  <Link className="kMore" href={"/portfolio/" + work.slug}>
                    Повний проєкт <SiteArrow direction="upRight" />
                  </Link>
                </div>
                <Estimate project={work}>Розрахувати схожу кухню</Estimate>
              </div>
            </div>
          </dialog>
        </section>
      )}
      <section id="cost" className="dark">
        <small className="tag">Вартість кухні</small>
        <h2>Що формує ціну?</h2>
        <div className="explore">
          {featured ? (
            <div className="map">
              <Image
                src="/images/kitchens/corner.webp"
                width={1200}
                height={900}
                alt="Кутова кухня з двома ярусами зберігання"
              />
              <div id="pins">
                {parts.map(([x, y, t], i) => (
                  <button
                    key={t}
                    aria-label={t}
                    aria-pressed={active === i}
                    style={{ left: x + "%", top: y + "%" }}
                    onClick={() => pin(i)}
                  >
                    {number(i)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              {parts.map(([, , t], i) => (
                <button className="fallback" key={t} onClick={() => pin(i)}>
                  {number(i)}　{t}
                </button>
              ))}
            </div>
          )}
          <div className="explain">
            <small>Деталь {number(active)} / 06</small>
            <div aria-live="polite">
              <h3>{parts[active][2]}</h3>
              <p>{parts[active][3]}</p>
            </div>
            <Controls
              label="деталі"
              move={(n) => pin((active + n + parts.length) % parts.length)}
            />
            <hr />
            <p>
              Вартість рахуємо за актуальними цінами матеріалів і фурнітури на
              момент звернення.
            </p>
            <Estimate project={featured}>
              {featured ? "Розрахувати схожу кухню" : "Розрахувати кухню"}
            </Estimate>
          </div>
        </div>
      </section>
      <Planning example={featured} />
      <section className="white split story">
        <Image
          src={glass?.image ?? "/images/materials/material-facades.webp"}
          alt={glass?.alt ?? "Фасади"}
          width={900}
          height={1100}
        />
        <div>
          <small className="tag">Індивідуальний проєкт</small>
          <h2>Від ранкової кави до вечері разом.</h2>
          <p>
            Де ви ставите гарячий посуд? Якою рукою відкриваєте холодильник? Де
            зручно залишати кавомашину? З таких відповідей складається план
            вашої кухні.
          </p>
          <h3>Продумано до деталей</h3>
          <p>
            Звіряємо розміри техніки, перевіряємо, чи не заважають одне одному
            відкриті дверцята, і залишаємо місце для підготовки продуктів між
            мийкою та плитою.
          </p>
          {glass && (
            <Link className="link" href={"/portfolio/" + glass.slug}>
              Роздивитися кухню з вітриною{" "}
              <SiteArrow direction="upRight" inline />
            </Link>
          )}
        </div>
      </section>
      <section>
        <small className="tag">Матеріали та фурнітура</small>
        <h2>Деталі зблизька.</h2>
        <div id="textures">
          {textures.map(([t, d, , pos], i) => {
            const p = [
              featured,
              projects.find(
                (x) => x.slug === "kutova-kukhnia-v-olyvkovomu-kolori",
              ),
              glass,
            ][i];
            return (
              <Link key={t} href={p ? "/portfolio/" + p.slug : "/materials"}>
                <span className="crop">
                  <Image
                    width={800}
                    height={600}
                    alt=""
                    src={
                      p?.image ??
                      "/images/materials/material-" +
                        ["facades", "worktop", "hardware"][i] +
                        ".webp"
                    }
                    style={{ transformOrigin: pos }}
                  />
                </span>
                <strong>
                  {t} <SiteArrow direction="upRight" inline />
                </strong>
                <span>{d}</span>
              </Link>
            );
          })}
        </div>
        <Link href="/materials" className="link">
          Матеріали та фурнітура <SiteArrow direction="upRight" inline />
        </Link>
      </section>
      <section id="process" className="white">
        <small className="tag">Як ми працюємо</small>
        <h2>Від запиту до монтажу.</h2>
        <div id="steps">
          {flow.map(([t], i) => (
            <button key={t} aria-pressed={phase === i} onClick={() => step(i)}>
              <small>{number(i)}</small>
              {t}
            </button>
          ))}
        </div>
        <div id="stage" aria-live="polite">
          <h3>{flow[phase][0]}</h3>
          <p>{flow[phase][1]}</p>
          {phase < flow.length - 1 ? (
            <button className="link" onClick={() => step(phase + 1)}>
              Далі · {flow[phase + 1][0]} <SiteArrow inline />
            </button>
          ) : (
            <Link className="link" href="/process">
              Детальніше про процес <SiteArrow direction="upRight" inline />
            </Link>
          )}
        </div>
      </section>
      <section className="split" id="faq">
        <div>
          <small className="tag">Поширені питання</small>
          <h2>Перед першим зверненням.</h2>
        </div>
        <div>
          {questions.map(([t, d], i) => (
            <details key={t}>
              <summary>
                <small>{number(i)}</small>
                {t}
              </summary>
              <p>{d}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="dark" id="end">
        {last && <Image src={last.image} fill alt="" sizes="100vw" />}
        <small className="tag">4HOME / Київ та передмістя</small>
        <h2>
          Якою буде
          <br />
          ваша кухня?
        </h2>
        <p>Надішліть фото, ескіз або приблизні розміри приміщення.</p>
        <Estimate>Отримати розрахунок</Estimate>
      </section>
    </main>
  );
}
