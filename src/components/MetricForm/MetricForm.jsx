import { useEffect, useId, useState } from "react";

import { activityTypesApi, goalCategoriesApi } from "../../utils/api/dictionaries.js";
import Label from "../Label/Label.jsx";

import "./styles.css";

const MetricForm = ({ metric, errors = {}, onChange }) => {
  const [goalCategories, setGoalCategories] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const formId = useId();

  useEffect(() => {
    goalCategoriesApi.list().then(setGoalCategories);
    activityTypesApi.list().then(setActivityTypes);
  }, []);

  const setField = (key) => (e) => {
    if (e.target.type === "number") {
      const raw = e.target.value;
      onChange(key, raw === "" ? null : Number(raw));
    } else {
      onChange(key, e.target.value);
    }
  };

  const errorText = (key) => errors[key]?.join(" ");
  const fieldId = (key) => `${formId}-${key}`;

  return (
    <div className="student-form-container">
      <Label htmlFor={fieldId("activity_type_id")} text="Тип активности" errorText={errorText("activity_type_id")} />
      <select
        id={fieldId("activity_type_id")}
        value={metric.activity_type_id ?? ""}
        onChange={(e) => onChange("activity_type_id", e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">Не выбрано</option>
        {activityTypes.map((at) => (
          <option key={at.id} value={at.id}>
            {at.name}
          </option>
        ))}
      </select>

      <Label htmlFor={fieldId("metric_date")} text="Дата" errorText={errorText("metric_date")} />
      <input
        id={fieldId("metric_date")}
        type="date"
        value={metric.metric_date ?? ""}
        onChange={setField("metric_date")}
      />

      <Label htmlFor={fieldId("steps")} text="Шаги" errorText={errorText("steps")} />
      <input id={fieldId("steps")} type="text" value={metric.steps ?? ""} onChange={setField("steps")} />

      <Label htmlFor={fieldId("calories")} text="Калории" errorText={errorText("calories")} />
      <input
        id={fieldId("calories")}
        type="number"
        min="0"
        value={metric.calories ?? ""}
        onChange={setField("calories")}
      />

      <Label htmlFor={fieldId("sleep_seconds")} text="Сон (секунды)" errorText={errorText("sleep_seconds")} />
      <input
        id={fieldId("sleep_seconds")}
        type="number"
        min="0"
        max="86400"
        value={metric.sleep_seconds ?? ""}
        onChange={setField("sleep_seconds")}
      />

      <Label htmlFor={fieldId("avg_pulse")} text="Средний пульс" errorText={errorText("avg_pulse")} />
      <input id={fieldId("avg_pulse")} type="number" value={metric.avg_pulse ?? ""} onChange={setField("avg_pulse")} />

      <Label htmlFor={fieldId("goal_category_id")} text="Цель" errorText={errorText("goal_category_id")} />
      <select
        id={fieldId("goal_category_id")}
        value={metric.goal_category_id ?? ""}
        onChange={(e) => onChange("goal_category_id", e.target.value ? Number(e.target.value) : null)}
      >
        <option value="">Без цели</option>
        {goalCategories.map((gc) => (
          <option key={gc.id} value={gc.id}>
            {gc.name}
          </option>
        ))}
      </select>

      <Label htmlFor={fieldId("goal_target")} text="Целевое значение" errorText={errorText("goal_target")} />
      <input
        id={fieldId("goal_target")}
        type="number"
        min="1"
        value={metric.goal_target ?? ""}
        onChange={setField("goal_target")}
      />

      <Label htmlFor={fieldId("note")} text="Примечание" errorText={errorText("note")} />
      <input id={fieldId("note")} type="text" maxLength={255} value={metric.note ?? ""} onChange={setField("note")} />
    </div>
  );
};

export default MetricForm;
