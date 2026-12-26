import { apiAddress } from "./api.js";

// Вспомогательная функция для получения понятного сообщения об ошибке
const getErrorMessage = async (response, defaultMessage) => {
  try {
    const errorData = await response.json();
    const code = errorData.code ? `[${errorData.code}] ` : "";
    const rawMessage = errorData.message || errorData.details || errorData.hint || defaultMessage;

    if (rawMessage.includes("daily_metrics_metric_date_key")) {
      return `${code}Дата уже существует в таблице. Выберите другую дату.`;
    }

    if (rawMessage.toLowerCase().includes("duplicate key")) {
      return `${code}Значение с таким наименованием уже существует.`;
    }

    if (rawMessage.toLowerCase().includes("check")) {
      return `${code}Нарушено ограничение проверки данных.`;
    }

    return `${code}${rawMessage.charAt(0).toUpperCase() + rawMessage.slice(1)}`;
  } catch {
    return defaultMessage;
  }
};

// Получение списка целей
export const getGoalCategories = async () => {
  const response = await fetch(`${apiAddress}/goal_categories?select=*`, {
    method: "GET",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка получения целей"));
  }

  return await response.json();
};

// Получение списка активностей
export const getActivityTypes = async () => {
  const response = await fetch(`${apiAddress}/activity_types?select=*`, {
    method: "GET",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка получения активностей"));
  }

  return await response.json();
};

// Создание цели
export const createGoalCategory = async (name) => {
  const response = await fetch(`${apiAddress}/goal_categories`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка создания цели"));
  }

  return await response.json();
};

// Создание активности
export const createActivityType = async (name) => {
  const response = await fetch(`${apiAddress}/activity_types`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка создания активности"));
  }

  return await response.json();
};

// Удаление цели
export const deleteGoalCategory = async (id) => {
  const response = await fetch(`${apiAddress}/goal_categories?id=eq.${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка удаления цели"));
  }
};

// Удаление активности
export const deleteActivityType = async (id) => {
  const response = await fetch(`${apiAddress}/activity_types?id=eq.${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка удаления активности"));
  }
};

// Обновление цели
export const updateGoalCategory = async (id, name) => {
  const response = await fetch(`${apiAddress}/goal_categories?id=eq.${id}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка обновления цели"));
  }

  return await response.json();
};

// Обновление активности
export const updateActivityType = async (id, name) => {
  const response = await fetch(`${apiAddress}/activity_types?id=eq.${id}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Ошибка обновления активности"));
  }

  return await response.json();
};

// Конфигурация справочников для страницы администрирования
export const dictionaries = [
  {
    key: "goal_categories",
    title: "Цели",
    api: { list: getGoalCategories, add: createGoalCategory, update: updateGoalCategory, remove: deleteGoalCategory },
  },
  {
    key: "activity_types",
    title: "Типы активности",
    api: { list: getActivityTypes, add: createActivityType, update: updateActivityType, remove: deleteActivityType },
  },
];

// Алиасы для совместимости со старым кодом
export const goalCategoriesApi = {
  list: getGoalCategories,
  add: createGoalCategory,
  update: updateGoalCategory,
  remove: deleteGoalCategory,
};

export const activityTypesApi = {
  list: getActivityTypes,
  add: createActivityType,
  update: updateActivityType,
  remove: deleteActivityType,
};
