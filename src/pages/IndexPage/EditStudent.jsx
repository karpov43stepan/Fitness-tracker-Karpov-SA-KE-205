import "./styles.css";

import { useEffect, useState } from "react";

import EditPanel from "../../components/EditPanel/EditPanel.jsx";
import MetricForm from "../../components/MetricForm/MetricForm.jsx";
import { deleteMetric, getMetrics, updateMetric } from "../../utils/api/metrics.js";

const EditMetric = ({ metricId, onUpdate }) => {
  const [loaded, setLoaded] = useState({ id: null, metric: null });
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!metricId) {
      return;
    }

    let actual = true;

    getMetrics().then((data) => {
      const found = data.find((m) => m.id === metricId);

      if (actual && found) {
        setLoaded({
          id: metricId,
          metric: { ...found, activity_type_id: found.activity_types?.id, goal_category_id: found.goal_categories?.id },
        });
        setErrors({});
      }
    });

    return () => {
      actual = false;
    };
  }, [metricId]);

  const currentMetric = loaded.id === metricId ? loaded.metric : null;

  const changeMetric = (key, value) => {
    setLoaded((prev) => ({ ...prev, metric: { ...prev.metric, [key]: value } }));
  };

  const validateMetricData = (metric) => {
    const errors = {};

    if (!metric.activity_type_id) {
      errors.activity_type_id = ["Выберите тип активности"];
    }

    if (!metric.metric_date) {
      errors.metric_date = ["Укажите дату"];
    }

    if (metric.steps === undefined || metric.steps === null || metric.steps === "") {
      errors.steps = ["Шаги должны быть заполнены"];
    } else if (isNaN(Number(metric.steps))) {
      errors.steps = ["Шаги должны быть числом"];
    } else if (Number(metric.steps) < 0) {
      errors.steps = ["Шаги должны быть >= 0"];
    }

    if (metric.calories === undefined || metric.calories === null || metric.calories === "" || metric.calories < 0) {
      errors.calories = ["Калории должны быть >= 0"];
    }

    if (
      metric.sleep_seconds === undefined ||
      metric.sleep_seconds === null ||
      metric.sleep_seconds === "" ||
      metric.sleep_seconds < 0 ||
      metric.sleep_seconds > 86400
    ) {
      errors.sleep_seconds = ["Сон должен быть от 0 до 86400 секунд"];
    }

    if (metric.avg_pulse === undefined || metric.avg_pulse === null || metric.avg_pulse === "") {
      errors.avg_pulse = ["Пульс должен быть заполнен"];
    } else if (isNaN(Number(metric.avg_pulse))) {
      errors.avg_pulse = ["Пульс должен быть числом"];
    }

    return errors;
  };

  const saveMetricHandler = () => {
    const validation = validateMetricData(currentMetric);

    if (Object.keys(validation).length) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSaveError("");

    const payload = {
      activity_type_id: currentMetric.activity_type_id,
      metric_date: currentMetric.metric_date,
      steps: Number(currentMetric.steps),
      calories: Number(currentMetric.calories),
      sleep_seconds: Number(currentMetric.sleep_seconds),
      avg_pulse: Number(currentMetric.avg_pulse),
      goal_category_id: currentMetric.goal_category_id ?? null,
      goal_target:
        currentMetric.goal_target === undefined ||
        currentMetric.goal_target === null ||
        currentMetric.goal_target === ""
          ? null
          : Number(currentMetric.goal_target),
      note: currentMetric.note ?? "",
    };

    updateMetric(currentMetric.id, payload)
      .then(() => onUpdate())
      .catch((e) => setSaveError(e.message));
  };

  const deleteMetricHandler = async (id) => {
    setSaveError("");

    deleteMetric(id)
      .then(() => onUpdate())
      .catch((e) => setSaveError(e.message));
  };

  return (
    <div className="edit-section">
      {currentMetric && (
        <EditPanel
          title="Редактирование метрики"
          error={saveError}
          onSave={saveMetricHandler}
          onDelete={() => deleteMetricHandler(metricId)}
        >
          <MetricForm metric={currentMetric} errors={errors} onChange={changeMetric} />
        </EditPanel>
      )}
    </div>
  );
};

export default EditMetric;
