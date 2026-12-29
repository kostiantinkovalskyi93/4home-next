import { SiteArrow } from "@/components/ui/SiteArrow";
import Link from "next/link";
import { ContextLink } from "@/components/common/ContextLink";

import { ProjectDetailGallery } from "./ProjectDetailGallery";
import styles from "./ProjectDetail.module.css";

export type ProjectDetailImage = {
  src: string;
  alt: string;
};

export type ProjectDetailMedia = {
  type: "photo" | "video";
  src: string;
  posterSrc?: string;
  alt: string;
};

export type ProjectDetailData = {
  id?: string;
  slug?: string;
  title: string;
  category: string;
  shortDescription?: string | null;
  clientTask?: string | null;
  solution?: string | null;
  location?: string | null;
  color?: string | null;
  productionTerm?: string | null;
  year?: number | null;
  materials?: Array<{ label: string; value: string }>;
  hardware?: Array<{ label: string; value: string }>;
  features?: string | null;
  images: ProjectDetailImage[];
  media?: ProjectDetailMedia[];
};

type Props = {
  project: ProjectDetailData;
  preview?: boolean;
  editHref?: string;
};

export function ProjectDetail({ project, preview = false, editHref }: Props) {
  const category = (
    {
      Кухні: "kitchens",
      "Розпашні шафи": "hinged",
      "Шафи-купе": "sliding",
      "Інші меблі": "furniture",
    } as Record<string, string>
  )[project.category];
  const categoryHref = category
    ? "/portfolio?category=" + category
    : "/portfolio";
  const service =
    category === "kitchens"
      ? "/kitchens"
      : category === "furniture"
        ? "/furniture"
        : "/wardrobes";
  const specs = [
    project.location ? ["Локація", project.location] : null,
    ["Тип меблів", project.category],
    project.year ? ["Рік", String(project.year)] : null,
    project.color ? ["Колір", project.color] : null,
    project.productionTerm
      ? ["Термін виготовлення", project.productionTerm]
      : null,
  ].filter(Boolean) as [string, string][];

  const media: ProjectDetailMedia[] =
    project.media && project.media.length > 0
      ? project.media
      : project.images.map((image) => ({
          type: "photo" as const,
          ...image,
        }));

  const normalizedTitle = project.title.trim();
  const titleLength = normalizedTitle.length;
  const titleWordCount = normalizedTitle.split(/\s+/).filter(Boolean).length;

  const titleClassName =
    titleLength >= 68 || titleWordCount >= 9
      ? styles.titleLong
      : titleLength >= 42 || titleWordCount >= 6
        ? styles.titleMedium
        : styles.titleShort;

  return (
    <main
      className={styles.page}
      data-project-id={preview ? undefined : project.id}
      data-project-slug={preview ? undefined : project.slug}
    >
      {preview && (
        <div className={styles.previewBar}>
          <span>ПОПЕРЕДНІЙ ПЕРЕГЛЯД</span>
          <span>Так виглядатиме опублікована сторінка</span>
          {editHref && (
            <Link href={editHref}><SiteArrow direction="left" inline /> Повернутися до редагування</Link>
          )}
        </div>
      )}

      <section className={styles.hero}>
        <div className={styles.shell}>
          <div className={styles.breadcrumbs}>
            <Link href="/portfolio">Портфоліо</Link>
            <span>/</span>
            <Link href={categoryHref}>{project.category}</Link>
          </div>

          <div className={styles.heroGrid}>
            <div className={styles.copy}>
              <p className={styles.eyebrow}>РЕАЛІЗОВАНИЙ ПРОЄКТ</p>
              <h1 className={titleClassName}>{project.title}</h1>
              {project.shortDescription && (
                <p className={styles.lead}>{project.shortDescription}</p>
              )}
            </div>

            <ProjectDetailGallery
              media={media}
              title={project.title}
              description={project.shortDescription}
            />
            <div className={styles.summary}>
              <ContextLink className={styles.primary} data-estimate="project_top" href="/contacts#lead-form">
                Розрахувати вартість <span aria-hidden="true"><SiteArrow /></span>
              </ContextLink>
              {specs.length > 0 && (
                <dl className={styles.specs}>
                  {specs.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </section>

      {(project.clientTask || project.solution) && (
        <section className={styles.story}>
          <div className={styles.shell}>
            <div className={styles.storyIntro}>
              <p className={styles.eyebrow}>ІСТОРІЯ ПРОЄКТУ</p>
              <h2>
                Як ми створювали <span>ці меблі.</span>
              </h2>
            </div>

            <div className={styles.storyGrid}>
              {project.clientTask && (
                <article className={styles.storyCard}>
                  <div className={styles.storyCardHead}>
                    <span className={styles.storyNumber}>01</span>
                    <h3>Запит клієнта</h3>
                  </div>
                  <p>{project.clientTask}</p>
                </article>
              )}

              {project.solution && (
                <article className={styles.storyCard}>
                  <div className={styles.storyCardHead}>
                    <span className={styles.storyNumber}>
                      {project.clientTask ? "02" : "01"}
                    </span>
                    <h3>Що реалізували</h3>
                  </div>
                  <p>{project.solution}</p>
                </article>
              )}
            </div>
          </div>
        </section>
      )}

      {(project.materials?.length ||
        project.hardware?.length ||
        project.features) && (
        <section className={styles.details}>
          <div className={styles.shell}>
            <p className={styles.eyebrow}>КОМПЛЕКТАЦІЯ</p>
            <div className={styles.detailGrid}>
              <div>
                <h2>
                  Деталі <span>конструкції.</span>
                </h2>
              </div>
              <div className={styles.detailContent}>
                {!!project.materials?.length && <h3>Матеріали</h3>}
                {project.materials?.map((item, index) => (
                  <div
                    className={styles.detailRow}
                    key={`m-${item.label}-${item.value}-${index}`}
                  >
                    <span>{item.label || "Матеріал"}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
                {!!project.hardware?.length && <h3>Фурнітура</h3>}
                {project.hardware?.map((item, index) => (
                  <div
                    className={styles.detailRow}
                    key={`h-${item.label}-${item.value}-${index}`}
                  >
                    <span>{item.label || "Фурнітура"}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
                {project.features && (
                  <>
                    <h3>Особливості</h3>
                    <p className={styles.features}>{project.features}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className={styles.cta}>
        <div className={styles.shell}>
          <div>
            <p className={styles.eyebrow}>МЕБЛІ НА ЗАМОВЛЕННЯ</p>
            <h2>
              Подобається проєкт? <span>Обговорімо ваш.</span>
            </h2>
          </div>
          <div className={styles.actions}>
            <p>
              Надішліть посилання на цей проєкт і приблизні розміри. Підкажемо,
              як адаптувати конструкцію до вашого приміщення.
            </p>
            <ContextLink className={styles.primary} data-estimate="project_bottom" href="/contacts#lead-form">
              Розрахувати вартість <span aria-hidden="true"><SiteArrow /></span>
            </ContextLink>
            <Link className={styles.back} href={categoryHref}>
              Інші роботи в категорії <SiteArrow inline />
            </Link>
            {category && (
              <Link className={styles.back} href={service}>
                Про виготовлення меблів <SiteArrow inline />
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
