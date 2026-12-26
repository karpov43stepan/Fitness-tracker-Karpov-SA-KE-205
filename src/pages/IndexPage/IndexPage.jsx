import "../../components/EditPanel/styles.css";
import "../../components/SelectTable/styles.css";
import "./styles.css";

import { useCallback, useEffect, useState } from "react";

import Button from "../../components/Button/Button.jsx";
import Card from "../../components/Card/Card.jsx";
import MetricForm from "../../components/MetricForm/MetricForm.jsx";
import Modal from "../../components/Modal/Modal.jsx";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { createMetric, getMetrics } from "../../utils/api/metrics.js";
import EditMetric from "./EditStudent.jsx";
import MetricFilters from "./StudentFilters.jsx";

const columns = [
  { key: "metric_date", title: "Дата" },
  { key: "activity", title: "Активность" },
  { key: "steps", title: "Шаги" },
  { key: "calories", title: "Калории" },
  { key: "sleep", title: "Сон (ч)" },
  { key: "avg_pulse", title: "Средний пульс (уд/мин)" },
  { key: "goal", title: "Цель" },
  { key: "note", title: "Примечание" },
];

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

const IndexPage = () => {
  const [metricsList, setMetricsList] = useState([]);
  const [currentMetricId, setCurrentMetricId] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newMetric, setNewMetric] = useState({});
  const [addErrors, setAddErrors] = useState({});
  const [addError, setAddError] = useState("");
  const [filters, setFilters] = useState({ date: "", activity: "" });

  const openAddDialog = () => {
    setNewMetric({});
    setAddErrors({});
    setAddError("");
    setIsAddOpen(true);
  };

  const closeAddDialog = () => setIsAddOpen(false);

  const changeNewMetric = (key, value) => {
    setNewMetric((prev) => ({ ...prev, [key]: value }));
  };

  const saveNewMetric = () => {
    const validation = validateMetricData(newMetric);

    if (Object.keys(validation).length) {
      setAddErrors(validation);
      return;
    }

    setAddErrors({});
    setAddError("");

    const payload = {
      activity_type_id: newMetric.activity_type_id,
      metric_date: newMetric.metric_date,
      steps: Number(newMetric.steps),
      calories: Number(newMetric.calories),
      sleep_seconds: Number(newMetric.sleep_seconds),
      avg_pulse: Number(newMetric.avg_pulse),
      goal_category_id: newMetric.goal_category_id ?? null,
      goal_target:
        newMetric.goal_target === undefined || newMetric.goal_target === null || newMetric.goal_target === ""
          ? null
          : Number(newMetric.goal_target),
      note: newMetric.note ?? "",
    };

    createMetric(payload)
      .then(() => {
        closeAddDialog();
        updateMetricsList();
      })
      .catch((e) => setAddError(e.message));
  };

  const updateMetricsList = useCallback(() => {
    getMetrics().then((data) => {
      setMetricsList(data);
      setCurrentMetricId((prev) => (data.some((m) => m.id === prev) ? prev : (data[0]?.id ?? null)));
    });
  }, []);

  useEffect(() => {
    void updateMetricsList();
  }, [updateMetricsList]);

  const filteredMetrics = metricsList.filter((m) => {
    if (filters.date && m.metric_date !== filters.date) {
      return false;
    }

    if (filters.activity && String(m.activity_types?.id) !== filters.activity) {
      return false;
    }

    return true;
  });

  return (
    <>
      <PageLayout title="Ежедневные метрики фитнес-трекера">
        <div className="main-table">
          <Card>
            <div className="table-title">
              <h3>Список метрик</h3>
              <Button type="secondary" onClick={openAddDialog}>
                +
              </Button>
            </div>
            <MetricFilters onApply={(newFilters) => setFilters(newFilters)} />
            <table className="item-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key}>{col.title}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredMetrics.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setCurrentMetricId(m.id)}
                    className={m.id === currentMetricId ? "selected" : ""}
                  >
                    <td>{m.metric_date}</td>
                    <td>{m.activity_types?.name || "-"}</td>
                    <td>{m.steps}</td>
                    <td>{m.calories}</td>
                    <td>{Math.round((m.sleep_seconds || 0) / 3600)}</td>
                    <td>{m.avg_pulse}</td>
                    <td>
                      {m.goal_categories?.name || "-"}
                      {m.goal_target ? ` (${m.goal_target})` : ""}
                    </td>
                    <td>{m.note || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <EditMetric metricId={currentMetricId} onUpdate={updateMetricsList} />
      </PageLayout>
      {isAddOpen && (
        <Modal title="Новая метрика" onClose={closeAddDialog}>
          <MetricForm metric={newMetric} errors={addErrors} onChange={changeNewMetric} />
          {addError && <p className="save-error">{addError}</p>}
          <div className="edit-buttons-section">
            <Button type="secondary" onClick={closeAddDialog}>
              Отмена
            </Button>
            <Button type="success" onClick={saveNewMetric}>
              Сохранить
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
};

export default IndexPage;
