import { useEffect, useState } from "react";

import "./styles.css";

import Button from "../../components/Button/Button.jsx";
import { activityTypesApi } from "../../utils/api/dictionaries.js";

const emptyFilters = { date: "", activity: "" };

const MetricFilters = ({ onApply }) => {
  const [activityTypes, setActivityTypes] = useState([]);
  const [draft, setDraft] = useState(emptyFilters);

  useEffect(() => {
    activityTypesApi.list().then(setActivityTypes);
  }, []);

  const setField = (field) => (e) => setDraft((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="table-filters">
      <div className="table-inputs">
        <div className="name-search">
          <input type="date" placeholder="Дата" value={draft.date} onChange={setField("date")} />
        </div>
        <div className="group-select">
          <select value={draft.activity} onChange={setField("activity")}>
            <option value="">Все активности</option>
            {activityTypes.map((at) => (
              <option key={at.id} value={at.id}>
                {at.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Button type="secondary" onClick={() => onApply(draft)}>
        Применить фильтры
      </Button>
    </div>
  );
};

export default MetricFilters;
