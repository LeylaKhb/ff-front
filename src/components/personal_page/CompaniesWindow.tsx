import React, {useEffect, useMemo, useRef, useState} from "react";
import {Person} from "../../models/Person";
import Form from "../forms/Form";
import {Company} from "../../models/Company";
import {BASE_URLS} from "../../config/urls";
import {apiFetch} from "../../utils/api";
import {BtnSpinner} from "../fields/BtnSpinner";

interface CompaniesWindowProps {
    person: Person | undefined;
}

interface CompanyResolveResponse {
    inn: string;
    foundCompany: boolean;
    selfEmployed: boolean;
    name: string | null;
    fio: string | null;
    message: string | null;
}

const CompaniesWindow: React.FC<CompaniesWindowProps> = ({person}) => {
    const [inn, setInn] = useState("");
    const [innError, setInnError] = useState("");

    const [fio, setFio] = useState("");
    const [fioError, setFioError] = useState("");

    const [name, setName] = useState("");
    const [isSelfEmployed, setIsSelfEmployed] = useState(false);

    const [searchingInn, setSearchingInn] = useState(false);
    const [saving, setSaving] = useState(false);

    // анти-гонки и отмена запросов
    const reqSeq = useRef(0);
    const abortRef = useRef<AbortController | null>(null);
    const debounceRef = useRef<number | null>(null);

    // ===== helpers =====
    function resetResolved() {
        setName("");
        setIsSelfEmployed(false);
        setFio("");
        setFioError("");
    }

    function handleInnInput(e: React.ChangeEvent<HTMLInputElement>) {
        const inputValue = e.target.value;

        // только цифры и максимум 12
        const lastChar = inputValue.charAt(inputValue.length - 1);
        if (lastChar && (isNaN(Number(lastChar)) || lastChar === " " || inputValue.length === 13)) {
            e.target.value = inputValue.slice(0, -1);
            return;
        }

        setInn(inputValue);
    }

    function handleFioInput(e: React.ChangeEvent<HTMLInputElement>) {
        const inputValue = e.target.value;

        const lastChar = inputValue.charAt(inputValue.length - 1);
        if (lastChar && !/^[a-zA-Zа-яА-ЯёЁ ]$/.test(lastChar)) {
            e.target.value = inputValue.slice(0, -1);
            return;
        }

        setFio(inputValue);
        setFioError("");

        if (inputValue.trim()) {
            setName(inputValue.trim());
        } else {
            setName("");
            setFioError("Необходимо ввести ФИО");
        }
    }

    function checkInn() {
        if (!/^\d{10}(\d{2})?$/.test(inn)) {
            setInnError("ИНН должен состоять из 10 или 12 цифр");
            return false;
        }
        return true;
    }

    function checkSelfEmployed() {
        if (isSelfEmployed) {
            if (inn.length !== 12) {
                setInnError("ИНН должен состоять из 12 цифр");
                return false;
            }
            if (!fio.includes(" ")) {
                setFioError("Введите корректный ФИО");
                return false;
            }
        }
        return true;
    }

    const canAdd = useMemo(() => {
        if (saving) return false;
        if (!/^\d{10}(\d{2})?$/.test(inn)) return false;
        if (!name.trim()) return false;

        if (isSelfEmployed) {
            if (inn.length !== 12) return false;
            if (!fio.trim() || !fio.includes(" ")) return false;
        }
        return true;
    }, [saving, inn, name, isSelfEmployed, fio]);

    // ===== resolve by inn (backend) =====
    useEffect(() => {
        // чистим сообщения при любом изменении
        setInnError("");

        // если длина не 10/12 — сбрасываем найденное и отменяем запросы
        if (inn.length !== 10 && inn.length !== 12) {
            setSearchingInn(false);
            resetResolved();

            reqSeq.current++;
            if (abortRef.current) abortRef.current.abort();
            abortRef.current = null;

            if (debounceRef.current) window.clearTimeout(debounceRef.current);
            debounceRef.current = null;
            return;
        }

        // debounce на 350мс
        if (debounceRef.current) window.clearTimeout(debounceRef.current);

        debounceRef.current = window.setTimeout(async () => {
            const seq = ++reqSeq.current;

            // отменяем предыдущий запрос
            if (abortRef.current) abortRef.current.abort();
            const controller = new AbortController();
            abortRef.current = controller;

            setSearchingInn(true);
            resetResolved();

            try {
                const resp = await apiFetch(
                    `${BASE_URLS.api}/companies/resolve?inn=${encodeURIComponent(inn)}`,
                    {
                        method: "GET",
                        signal: controller.signal,
                        headers: {"Content-Type": "application/json"},
                    } as any // если твой apiFetch типизирован без signal — расширь типы или оставь any
                );

                if (!resp.ok) throw new Error("Не удалось проверить ИНН");

                const data = (await resp.json()) as CompanyResolveResponse;
                if (seq !== reqSeq.current) return;

                if (data.selfEmployed) {
                    setIsSelfEmployed(true);
                    setInnError("Найден самозанятый");

                    if (data.fio) {
                        setFio(String(data.fio));
                        setName(String(data.fio));
                        setFioError("");
                    } else {
                        setFio("");
                        setName("");
                    }
                    return;
                }

                if (data.foundCompany && data.name) {
                    setIsSelfEmployed(false);
                    setName(String(data.name));
                    setInnError("");
                    return;
                }

                setInnError(data.message || "Такая компания не найдена");
                setName("");
            } catch (e: any) {
                if (e?.name === "AbortError") return;
                if (seq !== reqSeq.current) return;

                setInnError(e?.message || "Ошибка при проверке ИНН");
                setName("");
            } finally {
                if (seq !== reqSeq.current) return;
                setSearchingInn(false);
            }
        }, 350);

        return () => {
            if (debounceRef.current) window.clearTimeout(debounceRef.current);
        };
    }, [inn]);

    // ===== actions =====
    async function addInn() {
        setInnError("");
        setFioError("");

        const isInnCorrect = checkInn();
        const isSelfEmployedCorrect = checkSelfEmployed();
        if (!isInnCorrect || !isSelfEmployedCorrect || !name.trim()) return;

        setSaving(true);
        try {
            const payload: Company = new Company(name.trim(), inn.trim());

            const resp = await apiFetch(`${BASE_URLS.api}/companies/add`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(payload),
            });

            if (!resp.ok) throw new Error("Не удалось добавить компанию");

            window.location.assign(`${BASE_URLS.app}/personal_account`);
        } catch (e: any) {
            setInnError(e?.message || "Ошибка добавления компании");
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteCompany(companyInn: string) {
        try {
            const resp = await apiFetch(`${BASE_URLS.api}/companies/delete/${companyInn}`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
            });

            if (!resp.ok) throw new Error("Ошибка при удалении компании");

            window.location.assign(`${BASE_URLS.app}/personal_account`);
        } catch (e: any) {
            setInnError(e?.message || "Ошибка при удалении компании");
        }
    }

    return (
        <div style={{display: "flex", flexDirection: "column", minHeight: "60vh"}}>
            <div
                style={{
                    display: person?.companies?.length ? "none" : "flex",
                    color: "red",
                    textAlign: "center",
                }}
            >
                Добавьте свои компании, чтобы продолжить работу с сайтом
            </div>

            <div className="schedule_form_title">Добавленные компании:</div>

            {person?.companies?.length ? (
                <div className="companies-container">
                    {person.companies.map((company, index) => (
                        <div key={`company-${company.inn}`} className="company-item">
                            <span className="company-number">{index + 1}. </span>
                            <span className="company-name">{company.companyName}</span>
                            <span className="company-inn"> ({company.inn})</span>

                            <a
                                href="#"
                                className="delete-company-link"
                                style={{
                                    marginLeft: "10px",
                                    color: "red",
                                    textDecoration: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    verticalAlign: "middle",
                                }}
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleDeleteCompany(company.inn);
                                }}
                                title="Удалить компанию"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="icon icon-tabler icons-tabler-outline icon-tabler-trash"
                                    style={{verticalAlign: "middle"}}
                                >
                                    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                                    <path d="M4 7l16 0"/>
                                    <path d="M10 11l0 6"/>
                                    <path d="M14 11l0 6"/>
                                    <path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/>
                                    <path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/>
                                </svg>
                            </a>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="no-companies" style={{marginBottom: 15}}>
                    Нет добавленных компаний
                </div>
            )}

            <div style={{marginTop: "auto"}}>
                <div className="schedule_form_title">Добавить новую компанию:</div>

                <Form
                    handleInput={handleInnInput}
                    error={innError}
                    text={inn}
                    label="ИНН"
                    name="inn"
                />

                {searchingInn && (
                    <div style={{textAlign: "center", marginTop: 6, opacity: 0.8}}>Проверяем ИНН…</div>
                )}

                {isSelfEmployed ? (
                    <Form
                        handleInput={handleFioInput}
                        error={fioError}
                        defaultValue={fio}
                        text={fio}
                        label="ФИО"
                        name="fio"
                    />
                ) : (
                    <div style={{marginTop: 8}}>{!innError && name ? name : ""}</div>
                )}

                <div style={{display: "flex", alignItems: "center", justifyContent: "center"}}>
                    <button className="change_password_button" onClick={addInn} disabled={!canAdd}>
                        {saving ? <BtnSpinner/> : "Добавить"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CompaniesWindow;
