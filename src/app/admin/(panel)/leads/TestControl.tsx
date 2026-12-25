"use client";
import { useState, useTransition } from "react";
import { setLeadTest } from "./actions";
import styles from "./Tag.module.css";

export function TestControl({ id, test }: { id: string; test: boolean }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <div className={styles.control}>
      <strong>{test ? "Тестова" : "Реальна"}</strong>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (
            !window.confirm(
              test
                ? "Враховувати заявку в аналітиці?"
                : "Виключити заявку з аналітики як тестову?",
            )
          )
            return;
          setError(false);
          start(async () => {
            try {
              await setLeadTest(id, !test);
            } catch {
              setError(true);
            }
          });
        }}
      >
        {busy
          ? "Зберігаємо…"
          : test
            ? "Позначити як реальну"
            : "Позначити як тестову"}
      </button>
      {error && (
        <span role="alert">
          Не вдалося зберегти. Оновіть сторінку й перевірте тип заявки.
        </span>
      )}
    </div>
  );
}
