import { apiAddress } from "./api.js";

const getErrorMessage = async (response, defaultMessage) => {
  try {
    const errorData = await response.json();
    const code = errorData.code ? `[${errorData.code}] ` : "";
    const rawMessage = errorData.message || errorData.details || errorData.hint || defaultMessage;

    if (rawMessage.includes("daily_metrics_metric_date_key")) {
      return `${code}Дата уже существует в таблице. Выберите другую дату.`;
    }

    if (rawMessage.toLowerCase().includes("duplicate key")) {
      return `${code}Запись с такими данными уже существует.`;
    }

    if (rawMessage.toLowerCase().includes("check")) {
      return `${code}${rawMessage}`;
    }

    return `${code}${rawMessage.charAt(0).toUpperCase() + rawMessage.slice(1)}`;
  } catch {
    return defaultMessage;
  }
};

export const getMetrics = async () => {
  const response = await fetch(
    `${apiAddress}/daily_metrics?select=*,activity_types(*),goal_categories(*)&order=metric_date.desc`,
    { method: "GET", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } },
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка получения метрик"));
  }

  return await response.json();
};

export const createMetric = async (metric) => {
  const response = await fetch(`${apiAddress}/daily_metrics`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(metric),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка создания метрики"));
  }

  return await response.json();
};

export const updateMetric = async (id, metric) => {
  const response = await fetch(`${apiAddress}/daily_metrics?id=eq.${id}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(metric),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка обновления метрики"));
  }

  return await response.json();
};

export const deleteMetric = async (id) => {
  const response = await fetch(`${apiAddress}/daily_metrics?id=eq.${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка удаления метрики"));
  }
};
