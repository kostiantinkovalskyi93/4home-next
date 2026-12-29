"use client";

import { appendFirstTouch } from "@/components/analytics/FirstTouchTracker";
import {
  classifyResponse,
  recordForm,
  type FormErrorKind,
} from "@/components/analytics/formEvents";
import Image from "next/image";
import Link from "next/link";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  InstagramIcon,
  MailIcon,
  TelegramIcon,
} from "@/components/ui/ContactIcons";
import { PhonePair } from "@/components/common/PhonePair";
import { CONTACTS } from "@/data/contacts";

import styles from "./LeadForm.module.css";

const MAX_FILES = 3;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_COMMENT_LENGTH = 1500;
const ATTRIBUTED_COMMENT_MAX_LENGTH = 1250;

const TURNSTILE_SCRIPT_ID = "cloudflare-turnstile-script";

const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const furnitureOptions = [
  "Кухня",
  "Розпашна шафа",
  "Шафа-купе",
  "ТВ-тумба / комод",
  "Меблі у передпокій",
  "Інші меблі",
  "Поки не визначився",
] as const;

type FormState = {
  name: string;
  phone: string;
  furnitureType: string;
  dimensions: string;
  comment: string;
  website: string;
};

export type LeadSourceContext = {
  type: "portfolio_project";
  projectId: string;
  projectSlug: string;
  projectTitle: string;
  projectCategory: string;
  projectPath: string;
  coverImage?: string;
};

type LeadFormProps = {
  sourceContext?: LeadSourceContext | null;
  sourcePath?: string;
  defaultComment?: string;
  defaultFurniture?: string;
  headingLevel?: "h1" | "h2";
};

type FilePreview = {
  file: File;
  url: string;
};

type SubmitError = {
  title: string;
  message: string;
};

type ApiErrorResponse = {
  ok?: boolean;
  error?: string;
};

type TurnstileRenderOptions = {
  sitekey: string;
  size: "flexible" | "compact";
  theme?: "light" | "dark" | "auto";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: TurnstileRenderOptions,
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const initialFormState: FormState = {
  name: "",
  phone: "",
  furnitureType: "Кухня",
  dimensions: "",
  comment: "",
  website: "",
};

function getFurnitureTypeForSource(sourceContext?: LeadSourceContext | null) {
  if (!sourceContext) return initialFormState.furnitureType;

  if (sourceContext.projectCategory === "Кухні") return "Кухня";
  if (sourceContext.projectCategory === "Розпашні шафи") {
    return "Розпашна шафа";
  }
  if (sourceContext.projectCategory === "Шафи-купе") return "Шафа-купе";
  if (sourceContext.projectCategory === "Інші меблі") return "Інші меблі";

  return initialFormState.furnitureType;
}

function createInitialFormState(
  sourceContext?: LeadSourceContext | null,
): FormState {
  return {
    ...initialFormState,
    furnitureType: getFurnitureTypeForSource(sourceContext),
  };
}

function normalizePhoneInput(raw: string) {
  const value = raw.trim().replace(/[\s().–-]/g, "");
  if (/^0\d{9}$/.test(value)) return "+38" + value;
  if (/^380\d{9}$/.test(value)) return "+" + value;
  return value;
}
function isValidPhone(raw: string) {
  const value = normalizePhoneInput(raw);
  if (value.startsWith("+380")) return /^\+380[1-9]\d{8}$/.test(value);
  return /^\+[1-9]\d{9,14}$/.test(value);
}
function FormIcon({
  kind,
}: {
  kind: "up" | "right" | "plus" | "close" | "check";
}) {
  const paths = {
    up: "M12 21V3 M5 10L12 3L19 10",
    right: "M3 12H21 M14 5L21 12L14 19",
    plus: "M4 12H20 M12 4V20",
    close: "M5 5L19 19 M5 19L19 5",
    check: "M3 12L9 18L21 6",
  };
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[kind]} />
    </svg>
  );
}
function formatFileSize(bytes: number) {
  if (bytes < 1048576) return `${Math.ceil(bytes / 1024)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

function getSubmitError({
  status,
  errorCode,
  retryAfter,
}: {
  status: number;
  errorCode?: string;
  retryAfter?: string | null;
}): SubmitError {
  if (status === 429 || errorCode === "Too many requests") {
    const seconds = Number(retryAfter);

    const waitMessage =
      Number.isFinite(seconds) && seconds > 0
        ? `Зачекайте приблизно ${seconds} секунд та спробуйте ще раз.`
        : "Зачекайте приблизно хвилину та спробуйте ще раз.";

    return {
      title: "Забагато спроб за короткий час",
      message: `Ви надіслали кілька заявок поспіль. ${waitMessage}`,
    };
  }

  if (
    errorCode === "Turnstile verification required" ||
    errorCode === "Turnstile verification failed" ||
    errorCode === "Turnstile hostname rejected"
  ) {
    return {
      title: "Не вдалося пройти перевірку безпеки",
      message:
        "Оновіть перевірку Cloudflare та спробуйте надіслати заявку ще раз.",
    };
  }

  if (errorCode === "Invalid phone") {
    return {
      title: "Перевірте номер телефону",
      message:
        "Вкажіть коректний номер телефону, за яким можна з вами зв’язатися.",
    };
  }

  if (errorCode === "Too many files") {
    return {
      title: "Забагато фотографій",
      message: `До заявки можна додати не більше ${MAX_FILES} фото.`,
    };
  }

  if (errorCode === "Unsupported file type") {
    return {
      title: "Непідтримуваний формат фото",
      message:
        "До заявки можна додати фотографії у форматах JPG, PNG або WEBP.",
    };
  }

  if (errorCode === "File is too large") {
    return {
      title: "Фото завеликого розміру",
      message: "Розмір одного фото не повинен перевищувати 10 МБ.",
    };
  }

  if (errorCode === "Origin not allowed") {
    return {
      title: "Не вдалося надіслати заявку",
      message:
        "Форма недоступна з цієї адреси сайту. Спробуйте оновити сторінку.",
    };
  }

  if (
    status >= 500 ||
    errorCode === "Internal server error" ||
    errorCode === "Server configuration error"
  ) {
    return {
      title: "Сервіс тимчасово недоступний",
      message:
        "Не вдалося передати заявку. Спробуйте ще раз трохи пізніше або зателефонуйте нам.",
    };
  }

  return {
    title: "Не вдалося надіслати заявку",
    message: "Спробуйте ще раз. Якщо помилка повториться — зателефонуйте нам.",
  };
}

export function LeadForm({
  sourceContext: initialProject = null,
  sourcePath = "/contacts",
  defaultComment = "",
  defaultFurniture = "Поки не визначився",
  headingLevel = "h2",
}: LeadFormProps) {
  const Heading = headingLevel;
  const [sourceContext, setContext] = useState(initialProject);
  const projectNote = sourceContext
    ? `Референс із портфоліо: «${sourceContext.projectTitle}» (${sourceContext.projectPath})`
    : "";
  const reference = sourceContext
    ? projectNote.length <=
      MAX_COMMENT_LENGTH - ATTRIBUTED_COMMENT_MAX_LENGTH - 2
      ? projectNote
      : `Проєкт: ${sourceContext.projectPath}`
    : sourcePath !== "/contacts" && !initialProject
      ? `Сторінка звернення: ${sourcePath}`
      : "";
  const initialValues = () => ({
    ...createInitialFormState(sourceContext),
    comment: defaultComment,
    furnitureType: sourceContext
      ? getFurnitureTypeForSource(sourceContext)
      : defaultFurniture,
  });

  const [form, setForm] = useState<FormState>(initialValues);

  const [files, setFiles] = useState<FilePreview[]>([]);

  const [phoneError, setPhoneError] = useState("");
  const [fileError, setFileError] = useState("");

  const [submitError, setSubmitError] = useState<SubmitError | null>(null);

  const [turnstileError, setTurnstileError] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");

  const [status, setStatus] = useState<"idle" | "submitting" | "success">(
    "idle",
  );

  const filesRef = useRef<FilePreview[]>([]);

  const sending = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const submissionIdRef = useRef<string | null>(null);

  const phoneInputRef = useRef<HTMLInputElement>(null);

  const turnstileContainerRef = useRef<HTMLDivElement>(null);

  const turnstileWidgetIdRef = useRef<string | null>(null);

  const isSubmitting = status === "submitting";
  const isSuccess = status === "success";
  const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT;

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const canAddFiles = files.length < MAX_FILES;

  const accept = useMemo(() => ALLOWED_FILE_TYPES.join(","), []);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((item) => {
        URL.revokeObjectURL(item.url);
      });
    };
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey || isSuccess) {
      return;
    }

    let cancelled = false;
    const host = turnstileContainerRef.current;
    if (!host) return;
    const compact = host.clientWidth < 300;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (cancelled || !width || Math.round(width) < 300 === compact) return;
      observer.disconnect();
      setTurnstileToken("");
      setTurnstileError("");
      setAttempt((value) => value + 1);
    });
    observer.observe(host);

    const timer = window.setTimeout(() => {
      if (!cancelled)
        setTurnstileError(
          (previous) =>
            previous ||
            "Якщо перевірка не відображається, завантажте її ще раз.",
        );
    }, 25000);
    const renderTurnstile = () => {
      if (
        cancelled ||
        !window.turnstile ||
        !turnstileContainerRef.current ||
        turnstileWidgetIdRef.current
      ) {
        return;
      }

      try {
        turnstileWidgetIdRef.current = window.turnstile.render(
          turnstileContainerRef.current,
          {
            sitekey: turnstileSiteKey,
            theme: "light",
            size: compact ? "compact" : "flexible",

            callback: (token) => {
              if (cancelled) {
                return;
              }

              window.clearTimeout(timer);
              setTurnstileToken(token);
              setTurnstileError("");
            },

            "expired-callback": () => {
              if (cancelled) {
                return;
              }

              setTurnstileToken("");

              setTurnstileError("Час перевірки минув. Пройдіть її ще раз.");
            },

            "error-callback": () => {
              if (cancelled) {
                return;
              }

              setTurnstileToken("");

              setTurnstileError(
                "Не вдалося виконати перевірку. Спробуйте ще раз.",
              );
            },
          },
        );
      } catch {
        if (!cancelled) {
          setTurnstileToken("");

          setTurnstileError("Не вдалося завантажити перевірку безпеки.");
        }
      }
    };

    const script =
      document.getElementById(TURNSTILE_SCRIPT_ID) ??
      document.createElement("script");
    const failed = () => {
      if (!cancelled)
        setTurnstileError("Не вдалося завантажити перевірку безпеки.");
    };
    if (window.turnstile) renderTurnstile();
    else {
      script.addEventListener("load", renderTurnstile);
      script.addEventListener("error", failed);
      if (script instanceof HTMLScriptElement && !script.isConnected) {
        script.id = TURNSTILE_SCRIPT_ID;
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        document.head.appendChild(script);
      }
    }
    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      script.removeEventListener("load", renderTurnstile);
      script.removeEventListener("error", failed);
      if (window.turnstile && turnstileWidgetIdRef.current) {
        try {
          window.turnstile.remove(turnstileWidgetIdRef.current);
        } catch {
          // Widget could already be removed by Cloudflare.
        }
      }

      turnstileWidgetIdRef.current = null;
    };
  }, [turnstileSiteKey, isSuccess, attempt]);

  const resetTurnstile = () => {
    setTurnstileToken("");

    if (window.turnstile && turnstileWidgetIdRef.current) {
      try {
        window.turnstile.reset(turnstileWidgetIdRef.current);
      } catch {
        setTurnstileError("Оновіть сторінку, щоб повторити перевірку безпеки.");
      }
    }
  };

  const started = useRef(false);
  const markStarted = () => {
    if (started.current) return;
    started.current = true;
    recordForm({ name: "form_start" }, sourceContext?.projectId);
  };

  const updateField = (field: keyof FormState, value: string) => {
    if (field !== "website" && value.trim()) markStarted();
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (field === "phone") {
      setPhoneError("");
    }

    setSubmitError(null);
  };

  const checkingRef = useRef(false);
  const [checking, setChecking] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [viewer, setViewer] = useState<{ url: string; alt: string } | null>(
    null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    event.target.value = "";

    if (checkingRef.current || sending.current || !selectedFiles.length) {
      return;
    }

    markStarted();
    setFileError("");
    setSubmitError(null);

    const availableSlots = MAX_FILES - files.length;

    if (availableSlots <= 0) {
      setFileError(`Можна додати не більше ${MAX_FILES} фото.`);

      return;
    }

    const acceptedFiles: FilePreview[] = [];

    checkingRef.current = true;
    setChecking(true);
    try {
      const errors = new Set<string>();
      for (const file of selectedFiles) {
        if (
          !ALLOWED_FILE_TYPES.includes(
            file.type as (typeof ALLOWED_FILE_TYPES)[number],
          )
        )
          errors.add("Дозволені лише JPG, PNG та WEBP.");
        else if (!file.size) errors.add("Порожні файли пропущено.");
        else if (file.size > MAX_FILE_SIZE)
          errors.add("Файли понад 10 МБ пропущено.");
        else if (
          [...files, ...acceptedFiles].some(
            ({ file: f }) =>
              f.name === file.name &&
              f.size === file.size &&
              f.lastModified === file.lastModified,
          )
        )
          errors.add("Повторно вибране фото пропущено.");
        else if (acceptedFiles.length >= availableSlots)
          errors.add("Можна додати до трьох фото.");
        else {
          const url = URL.createObjectURL(file);
          try {
            const photo = new window.Image();
            photo.src = url;
            await photo.decode();
            acceptedFiles.push({ file, url });
          } catch {
            URL.revokeObjectURL(url);
            errors.add(
              "Не вдалося відкрити фото «" +
                file.name +
                "». Виберіть інший файл.",
            );
          }
        }
      }
      filesRef.current = [...files, ...acceptedFiles];
      setFiles(filesRef.current);
      setFileError([...errors].join(" "));
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  };
  const removeFile = (index: number) => {
    URL.revokeObjectURL(files[index].url);
    setFiles(files.filter((_, i) => i !== index));
    setFileError("");
    setSubmitError(null);
  };

  const resetForm = () => {
    files.forEach((item) => {
      URL.revokeObjectURL(item.url);
    });

    setFiles([]);
    setForm(initialValues());
    setPhoneError("");
    setFileError("");
    setSubmitError(null);
    setTurnstileError("");
    setTurnstileToken("");
  };

  const focusPhoneError = () => {
    phoneInputRef.current?.focus({ preventScroll: true });
    phoneInputRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
  };
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checkingRef.current || sending.current || isSuccess) return;

    // Keep the Worker's idempotency key across validation errors and retries.
    try {
      submissionIdRef.current ??= crypto.randomUUID();
    } catch {
      // The regular submit path handles unavailable UUID generation.
    }
    const id = submissionIdRef.current;
    const projectId = sourceContext?.projectId;
    if (id) recordForm({ name: "form_submit_attempt", id }, projectId);
    const recordError = (kind: FormErrorKind) => {
      if (id) recordForm({ name: "form_submit_error", id, kind }, projectId);
    };

    setPhoneError("");
    setSubmitError(null);

    if (!isValidPhone(form.phone)) {
      recordError("validation");
      setPhoneError("Вкажіть коректний номер телефону.");

      focusPhoneError();

      return;
    }

    if (!endpoint) {
      recordError("server");
      setSubmitError({
        title: "Форма тимчасово недоступна",
        message:
          "Не вдалося підключитися до сервісу заявок. Зателефонуйте нам або спробуйте пізніше.",
      });

      return;
    }

    if (!turnstileSiteKey) {
      recordError("captcha");
      setSubmitError({
        title: "Перевірка безпеки недоступна",
        message:
          "Оновіть сторінку та спробуйте ще раз. Якщо проблема залишиться — зателефонуйте нам.",
      });

      return;
    }

    if (!turnstileToken) {
      recordError("captcha");
      setTurnstileError("Дочекайтеся завершення перевірки безпеки.");

      return;
    }

    sending.current = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 120000);
    try {
      setStatus("submitting");

      const formData = new FormData();

      const submissionId = submissionIdRef.current ?? crypto.randomUUID();
      submissionIdRef.current = submissionId;
      formData.append("submissionId", submissionId);
      appendFirstTouch(formData);

      formData.append("name", form.name.trim());

      formData.append("phone", normalizePhoneInput(form.phone));

      formData.append("furnitureType", form.furnitureType);

      formData.append("dimensions", form.dimensions.trim());

      const userComment = form.comment.trim();
      const portfolioReference = reference;
      const submittedComment = portfolioReference
        ? [userComment, portfolioReference].filter(Boolean).join("\n\n")
        : userComment;

      formData.append("comment", submittedComment);

      if (sourceContext) {
        formData.append("leadSource", sourceContext.type);
        formData.append("projectId", sourceContext.projectId);
        formData.append("projectSlug", sourceContext.projectSlug);
        formData.append("projectTitle", sourceContext.projectTitle);
        formData.append("projectCategory", sourceContext.projectCategory);
        formData.append("sourcePath", sourceContext.projectPath);
      } else {
        formData.append("leadSource", "contacts");
        formData.append(
          "sourcePath",
          initialProject ? "/contacts" : sourcePath,
        );
      }

      formData.append("website", form.website);

      formData.append("cf-turnstile-response", turnstileToken);

      files.forEach(({ file }) => {
        formData.append("files", file);
      });

      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      let responseData: ApiErrorResponse = {};
      let invalidBody = false;

      try {
        responseData = (await response.json()) as ApiErrorResponse;
      } catch {
        invalidBody = response.status !== 204;
      }

      if (
        response.ok &&
        (invalidBody ||
          !responseData ||
          typeof responseData !== "object" ||
          Array.isArray(responseData) ||
          response.headers.get("content-type")?.includes("text/html") ||
          responseData?.ok === false ||
          responseData?.error)
      ) {
        recordError(
          controller.signal.aborted
            ? "timeout"
            : classifyResponse(response.status, responseData?.error),
        );
        setSubmitError({
          title: "Надсилання не підтверджено",
          message:
            "Перевірте зв’язок і повторіть спробу або зателефонуйте нам.",
        });
        setStatus("idle");
        resetTurnstile();
        return;
      }
      if (!response.ok) {
        recordError(
          controller.signal.aborted
            ? "timeout"
            : classifyResponse(response.status, responseData?.error),
        );
        if (responseData?.error === "Invalid phone") {
          setPhoneError("Вкажіть коректний номер телефону.");

          focusPhoneError();
        }

        setSubmitError(
          getSubmitError({
            status: response.status,
            errorCode: responseData?.error,
            retryAfter: response.headers.get("Retry-After"),
          }),
        );

        setStatus("idle");

        /*
         * Turnstile tokens are single-use.
         * After the Worker has checked one, we always
         * request a fresh token before another attempt.
         */
        resetTurnstile();

        return;
      }

      started.current = false;
      submissionIdRef.current = null;
      resetForm();
      setStatus("success");
    } catch (error) {
      recordError(
        controller.signal.aborted
          ? "timeout"
          : error instanceof TypeError
            ? "network"
            : "unknown",
      );
      setStatus("idle");

      setSubmitError({
        title: "Не вдалося з’єднатися із сервером",
        message:
          "Перевірте підключення до інтернету та спробуйте ще раз. Якщо проблема повториться — зателефонуйте нам.",
      });

      /*
       * We cannot know whether the request reached
       * Siteverify, therefore use a fresh token.
       */
      resetTurnstile();
    } finally {
      clearTimeout(timer);
      sending.current = false;
    }
  };

  if (status === "success") {
    return (
      <section className={styles.section} id="lead-form">
        <div className={`container ${styles.container}`}>
          <div
            className={styles.successCard}
            role="status"
            tabIndex={-1}
            ref={(el) => {
              el?.focus();
            }}
          >
            <span className={styles.successIcon} aria-hidden="true">
              <FormIcon kind="check" />
            </span>

            <p className={styles.eyebrow}>Заявку отримано</p>

            <Heading className={styles.successTitle}>Дякуємо</Heading>

            <p className={styles.successText}>
              {sourceContext ? (
                <>
                  Заявку щодо «{sourceContext.projectTitle}» отримано. Сергій
                  зв&apos;яжеться з вами для уточнення деталей.
                </>
              ) : (
                <>
                  Менеджер зв&apos;яжеться з вами для уточнення деталей проєкту.
                </>
              )}
            </p>

            <div className={styles.successActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setStatus("idle")}
              >
                Надіслати ще одну заявку
              </button>

              <Link href="/portfolio" className={styles.primaryLink}>
                Подивитися наші роботи
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.section} id="lead-form">
      <div className={`container ${styles.container}`}>
        <div className={styles.meta}>
          <span>4HOME / Контакти</span>
          <span>07 / Contacts</span>
        </div>
        <div className={styles.layout}>
          <div className={styles.intro}>
            <Heading className={styles.title}>
              Розрахувати <span>вартість меблів.</span>
            </Heading>
            <p className={styles.description}>
              Для заявки достатньо номера телефону. Зателефонуємо, уточнимо
              розміри й обговоримо матеріали та бюджет.
            </p>
            <div className={styles.contactCard}>
              <div>
                <span className={styles.contactLabel}>Зателефонуйте нам</span>

                <div className={styles.contactPeople}>
                  <div className={styles.contactPerson}>
                    <strong className={styles.contactName}>
                      {CONTACTS.primaryPhone.name}
                    </strong>
                    <a
                      href={CONTACTS.primaryPhone.href}
                      className={styles.contactPhone}
                    >
                      {CONTACTS.primaryPhone.display}
                    </a>
                  </div>

                  <div className={styles.contactPerson}>
                    <strong className={styles.contactName}>
                      {CONTACTS.secondaryPhone.name}
                    </strong>
                    <a
                      href={CONTACTS.secondaryPhone.href}
                      className={styles.contactPhone}
                    >
                      {CONTACTS.secondaryPhone.display}
                    </a>
                  </div>
                </div>
              </div>

              <div className={styles.channels}>
                <a
                  href={CONTACTS.email.href}
                  className={styles.channel}
                  aria-label="Написати на електронну пошту"
                  title="Написати на email"
                >
                  <MailIcon className={styles.channelIcon} />
                </a>

                <a
                  href={CONTACTS.telegram.href}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.channel}
                  aria-label="Написати у Telegram"
                >
                  <TelegramIcon className={styles.channelIcon} />
                </a>

                <a
                  href={CONTACTS.instagram.href}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.channel}
                  aria-label="Відкрити Instagram"
                >
                  <InstagramIcon className={styles.channelIcon} />
                </a>
              </div>
            </div>
          </div>

          <div className={styles.formCard}>
            <noscript>
              Щоб надіслати заявку, увімкніть JavaScript або зателефонуйте нам.
            </noscript>
            <form
              className={styles.form}
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isSubmitting}
            >
              <fieldset disabled={isSubmitting} className={styles.fields}>
                <legend>Заявка на розрахунок</legend>
                {sourceContext && (
                  <div className={styles.sourceContext}>
                    {sourceContext.coverImage && !coverFailed && (
                      <button
                        type="button"
                        className={styles.cover}
                        aria-label={`Збільшити обкладинку проєкту «${sourceContext.projectTitle}»`}
                        aria-haspopup="dialog"
                        onClick={() => {
                          if (!sourceContext.coverImage) return;
                          setViewer({
                            url: sourceContext.coverImage,
                            alt: sourceContext.projectTitle,
                          });
                          dialog.current?.showModal();
                        }}
                      >
                        <Image
                          src={sourceContext.coverImage}
                          alt=""
                          fill
                          sizes="128px"
                          onError={() => setCoverFailed(true)}
                        />
                        <span aria-hidden="true">
                          <FormIcon kind="plus" />
                        </span>
                      </button>
                    )}

                    <div>
                      <span className={styles.sourceContextLabel}>
                        Вибраний проєкт
                      </span>
                      <strong>{sourceContext.projectTitle}</strong>
                    </div>

                    <div className={styles.projectActions}>
                      <Link
                        target="_blank"
                        rel="noopener noreferrer"
                        href={sourceContext.projectPath}
                        className={styles.sourceContextLink}
                      >
                        Переглянути проєкт{" "}
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5 19 19 5M5 5h14v14" />
                        </svg>
                      </Link>
                      <button
                        type="button"
                        className={styles.retry}
                        onClick={() => setContext(null)}
                      >
                        Прибрати проєкт
                      </button>
                    </div>
                  </div>
                )}

                <div className={styles.field}>
                  <label htmlFor="lead-name">Ім’я</label>

                  <input
                    id="lead-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    placeholder="Ваше ім’я"
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="lead-phone">
                    Телефон <span className={styles.required}>*</span>
                  </label>

                  <input
                    ref={phoneInputRef}
                    id="lead-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    placeholder="+380 XX XXX XX XX"
                    value={form.phone}
                    aria-invalid={Boolean(phoneError)}
                    aria-describedby={
                      phoneError ? "lead-phone-error" : undefined
                    }
                    onChange={(e) => updateField("phone", e.target.value)}
                    onBlur={(e) => {
                      const value = normalizePhoneInput(e.target.value);
                      if (value !== form.phone) updateField("phone", value);
                      if (value && !isValidPhone(value))
                        setPhoneError(
                          "Перевірте номер. Наприклад, 099 123 45 67.",
                        );
                    }}
                  />

                  {phoneError ? (
                    <span
                      role="alert"
                      id="lead-phone-error"
                      className={styles.errorText}
                    >
                      {phoneError}
                    </span>
                  ) : (
                    <span className={styles.hint}>
                      Вкажіть номер, за яким можна з вами зв’язатися.
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="lead-furniture-type">Що потрібно</label>

                  <select
                    id="lead-furniture-type"
                    name="furnitureType"
                    value={form.furnitureType}
                    onChange={(event) =>
                      updateField("furnitureType", event.target.value)
                    }
                  >
                    {furnitureOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label htmlFor="lead-dimensions">Орієнтовні розміри</label>

                  <input
                    id="lead-dimensions"
                    name="dimensions"
                    type="text"
                    maxLength={120}
                    placeholder="Наприклад: 3,2 × 2,4 м"
                    value={form.dimensions}
                    onChange={(event) =>
                      updateField("dimensions", event.target.value)
                    }
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="lead-comment">Коментар</label>

                  <textarea
                    id="lead-comment"
                    name="comment"
                    rows={4}
                    maxLength={
                      sourceContext
                        ? ATTRIBUTED_COMMENT_MAX_LENGTH
                        : MAX_COMMENT_LENGTH -
                          (reference ? reference.length + 2 : 0)
                    }
                    placeholder="Що плануєте зберігати? Які кольори й матеріали подобаються?"
                    value={form.comment}
                    onChange={(event) =>
                      updateField("comment", event.target.value)
                    }
                  />
                </div>

                <div className={styles.honeypot} aria-hidden="true">
                  <label htmlFor="lead-website">Website</label>

                  <input
                    id="lead-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(event) =>
                      updateField("website", event.target.value)
                    }
                  />
                </div>

                <div className={styles.uploadSection}>
                  <div className={styles.uploadHeading}>
                    <div>
                      <strong>Фото або ескіз</strong>

                      <span>до 3 файлів</span>
                    </div>
                  </div>

                  {canAddFiles && (
                    <label className={styles.uploadArea}>
                      <input
                        type="file"
                        accept={accept}
                        multiple
                        disabled={checking}
                        onChange={handleFiles}
                      />

                      <span className={styles.uploadIcon} aria-hidden="true">
                        <FormIcon kind="up" />
                      </span>

                      <strong>Додати фото</strong>

                      <span>JPG, PNG, WEBP — до 10 МБ кожен</span>
                    </label>
                  )}

                  {files.length > 0 && (
                    <div className={styles.previews}>
                      {files.map((item, index) => (
                        <div className={styles.preview} key={item.url}>
                          <button
                            type="button"
                            className={styles.enlarge}
                            aria-label={`Переглянути фото ${index + 1}`}
                            onClick={() => {
                              setViewer({ url: item.url, alt: item.file.name });
                              dialog.current?.showModal();
                            }}
                          >
                            <Image
                              src={item.url}
                              alt={`Вибране фото ${index + 1}`}
                              fill
                              unoptimized
                              sizes="96px"
                              className={styles.previewImage}
                            />
                          </button>

                          <button
                            type="button"
                            disabled={checking}
                            className={styles.removeFile}
                            aria-label={`Видалити файл ${item.file.name}`}
                            onClick={() => removeFile(index)}
                          >
                            <FormIcon kind="close" />
                          </button>

                          <span className={styles.fileSize}>
                            {formatFileSize(item.file.size)}
                          </span>
                        </div>
                      ))}

                      {canAddFiles && (
                        <label
                          className={styles.addMore}
                          aria-label="Додати ще фото"
                        >
                          <input
                            type="file"
                            accept={accept}
                            multiple
                            disabled={checking}
                            onChange={handleFiles}
                          />

                          <span aria-hidden="true">
                            <FormIcon kind="plus" />
                          </span>
                        </label>
                      )}
                    </div>
                  )}

                  {checking && (
                    <span role="status" className={styles.hint}>
                      Перевіряємо фото…
                    </span>
                  )}
                  <dialog
                    ref={dialog}
                    className={styles.viewer}
                    aria-label="Перегляд фото"
                    onClose={() => setViewer(null)}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) dialog.current?.close();
                    }}
                  >
                    <button
                      type="button"
                      aria-label="Закрити фото"
                      onClick={() => dialog.current?.close()}
                    >
                      <FormIcon kind="close" />
                    </button>
                    {viewer && (
                      <div>
                        <Image
                          fill
                          unoptimized
                          src={viewer.url}
                          alt={viewer.alt}
                        />
                      </div>
                    )}
                  </dialog>
                  {fileError && (
                    <span role="alert" className={styles.errorText}>
                      {fileError}
                    </span>
                  )}
                </div>
              </fieldset>{" "}
              <div className={styles.turnstileSection}>
                <div ref={turnstileContainerRef} className={styles.turnstile} />

                {!turnstileSiteKey || !endpoint ? (
                  <span role="alert" className={styles.errorText}>
                    Форма тимчасово недоступна. Будь ласка, зателефонуйте нам.
                  </span>
                ) : (
                  !turnstileError &&
                  !turnstileToken && (
                    <span role="status" className={styles.hint}>
                      За потреби підтвердьте, що ви людина.
                    </span>
                  )
                )}
                {turnstileError && (
                  <span className={styles.errorText} role="alert">
                    {turnstileError}{" "}
                    <button
                      className={styles.retry}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        if (!window.turnstile)
                          document
                            .getElementById(TURNSTILE_SCRIPT_ID)
                            ?.remove();
                        setTurnstileError("");
                        setTurnstileToken("");
                        setAttempt((n) => n + 1);
                      }}
                    >
                      Повторити перевірку
                    </button>
                  </span>
                )}
              </div>
              {submitError && (
                <div className={styles.submitError} role="alert">
                  <strong>{submitError.title}</strong>

                  <span>{submitError.message}</span>

                  <PhonePair
                    primary={CONTACTS.primaryPhone}
                    secondary={CONTACTS.secondaryPhone}
                  />
                </div>
              )}
              <button
                type="submit"
                className={styles.submitButton}
                disabled={
                  checking || isSubmitting || !endpoint || !turnstileToken
                }
              >
                <span>
                  {isSubmitting ? "Надсилаємо..." : "Надіслати заявку"}
                </span>

                {!isSubmitting && (
                  <span aria-hidden="true">
                    <FormIcon kind="right" />
                  </span>
                )}
              </button>
              <p className={styles.consent}>
                Натискаючи кнопку, ви погоджуєтесь з обробкою персональних даних
                для зв’язку щодо вашої заявки.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
