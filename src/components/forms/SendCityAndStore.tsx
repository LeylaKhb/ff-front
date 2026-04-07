import React, {useEffect, useState} from "react";
import {BASE_URLS} from "../../config/urls";
import CalculatorDropdown from "../calculator/CalculatorDropdown";

interface SendCityAndStoreProps {
    handleSendCity: (city: string) => void;
    handleDepartureCity: (city: string) => void;
    handleStore: (store: string) => void;
    location: string;
}

const baseDepartureCities = ["Самара", "Тольятти"];
const baseStores = ["Wildberries", "Ozon", "Яндекс Маркет"];

const SendCityAndStore: React.FC<SendCityAndStoreProps> = ({
                                                               handleDepartureCity,
                                                               handleStore,
                                                               handleSendCity,
                                                               location
                                                           }) => {
    const isAdmin = location === "admin";

    const [departureCityIndex, setDepartureCityIndex] = useState(
        isAdmin ? baseDepartureCities.length : 0
    );

    const [storeIndex, setStoreIndex] = useState(
        isAdmin ? baseStores.length : 0
    );

    const departureCities =
        location === "admin" ? [...baseDepartureCities, ""] : baseDepartureCities;

    const stores =
        location === "admin" ? [...baseStores, ""] : baseStores;

    const [destinationCities, setDestinationCities] = useState<string[]>([]);
    const [destinationIndex, setDestinationIndex] = useState(0);

    function handleStoreIndex(index: number) {
        setStoreIndex(index);
        const store = stores[index];
        handleStore(store);
    }

    function handleDepartureCityIndex(index: number) {
        setDepartureCityIndex(index);
        const city = departureCities[index];
        handleDepartureCity(city);
    }

    function handleDestinationIndex(index: number) {
        setDestinationIndex(index);
        const city = destinationCities[index];
        handleSendCity(city);
    }

    useEffect(() => {
        if (isAdmin) {
            handleDepartureCity("");
            handleStore("");
            handleSendCity("");
        }
    }, []); // eslint-disable-line

    useEffect(() => {
        const store = stores[storeIndex];

        if (!store) {
            setDestinationCities([]);
            setDestinationIndex(0);
            return;
        }

        const fetchCities = async () => {
            try {
                const resp = await fetch(
                    `${BASE_URLS.api}/price_request/cities?store=${encodeURIComponent(store)}`,
                    {
                        headers: {
                            Accept: "application/json",
                        },
                    }
                );

                if (!resp.ok) {
                    setDestinationCities([]);
                    setDestinationIndex(0);
                    return;
                }

                const data: string[] = await resp.json();
                const cities = location === "admin" ? [...data, ""] : data;

                setDestinationCities(cities);
                if (location === "admin") {
                    const lastIndex = cities.length - 1;
                    setDestinationIndex(lastIndex);
                    handleSendCity(cities[lastIndex] ?? "");
                } else {
                    setDestinationIndex(0);
                    if (cities.length > 0) {
                        handleSendCity(cities[0]);
                    }
                }
            } catch (e) {
                console.error("Ошибка загрузки городов назначения:", e);
                setDestinationCities([]);
                setDestinationIndex(0);
            }
        };

        fetchCities();
        // 🔴 главное — без handleSendCity в зависимостях
    }, [storeIndex, location]);   // или вообще только [storeIndex], если location не меняется


    return (
        <div className="page_content" style={{flexFlow: "column"}}>
            <label className="calculator_label">Город отправки: </label>
            <CalculatorDropdown
                handleSelectClick={handleDepartureCityIndex}
                items={departureCities}
                selectTitle={departureCities[departureCityIndex]}
            />

            <label className="calculator_label">Склад: </label>
            <CalculatorDropdown
                handleSelectClick={handleStoreIndex}
                items={stores}
                selectTitle={stores[storeIndex]}
            />

            <label className="calculator_label">Город назначения: </label>
            <CalculatorDropdown
                handleSelectClick={handleDestinationIndex}
                items={destinationCities}
                selectTitle={destinationCities[destinationIndex] || ""}
            />
        </div>
    );
};

export default SendCityAndStore;
