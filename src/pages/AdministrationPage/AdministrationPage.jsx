import "./styles.css";

import { useCallback, useEffect, useState } from "react";

import Card from "../../components/Card/Card.jsx";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import SelectTable from "../../components/SelectTable/SelectTable.jsx";
import { dictionaries } from "../../utils/api/dictionaries.js";
import DictionaryValues from "./DictionaryValues.jsx";
import EditDictionaryValue from "./EditDictionaryValue.jsx";

const AdministrationPage = () => {
  const [dictKey, setDictKey] = useState(dictionaries[0].key);
  const [items, setItems] = useState([]);
  const [currentItemId, setCurrentItemId] = useState(null);
  const dictionary = dictionaries.find((d) => d.key === dictKey);

  const updateItems = useCallback(() => {
    dictionary.api.list().then((data) => {
      setItems(data);
      setCurrentItemId((prev) => (data.some((i) => i.id === prev) ? prev : (data[0]?.id ?? null)));
    });
  }, [dictionary]);

  useEffect(() => {
    void updateItems();
  }, [updateItems]);

  const selectDictionary = (key) => {
    setDictKey(key);
    setItems([]);
    setCurrentItemId(null);
  };

  const currentItem = items.find((i) => i.id === currentItemId);

  return (
    <PageLayout title="Администрирование">
      <div className="dict-section">
        <Card>
          <div className="table-title">
            <h3>Справочники</h3>
          </div>
          <SelectTable
            title="Наименование"
            items={dictionaries.map(({ key, title }) => ({ id: key, label: title }))}
            currentId={dictKey}
            onSelect={selectDictionary}
          />
        </Card>
      </div>
      <div className="values-section">
        <DictionaryValues
          dictionary={dictionary}
          items={items}
          currentId={currentItemId}
          onSelect={setCurrentItemId}
          onAdd={(name) => dictionary.api.add(name).then(updateItems)}
        />
      </div>
      <div className="edit-section">
        {currentItem && (
          <EditDictionaryValue key={currentItem.id} item={currentItem} api={dictionary.api} onUpdate={updateItems} />
        )}
      </div>
    </PageLayout>
  );
};

export default AdministrationPage;
