import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { HelmetProvider } from "react-helmet-async";
import Form from "../components/forms/Form";
import PasswordForm from "../components/forms/PasswordForm";
import { BASE_URLS } from "../config/urls";

const RecoverPassword: React.FC = () => {
    const [emailError, setEmailError] = useState("");
    const [emailText, setEmailText] = useState("");

    const [temporalPasswordError, setTemporalPasswordError] = useState("");
    const [temporalPassword, setTemporalPassword] = useState("");

    const [passwordError, setPasswordError] = useState("");
    const [passwordText, setPasswordText] = useState("");

    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [loading, setLoading] = useState(false);

    function handleEmailInput(e: React.ChangeEvent<HTMLInputElement>) {
        setEmailError("");
        setEmailText(e.target.value);
    }

    function handleTemporalPasswordInput(e: React.ChangeEvent<HTMLInputElement>) {
        setTemporalPasswordError("");
        setTemporalPassword(e.target.value);
    }

    function handlePasswordInput(e: React.ChangeEvent<HTMLInputElement>) {
        setPasswordError("");
        setPasswordText(e.target.value);
    }

    const isValidEmail = (email: string) =>
        /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+$/.test(email);

    function checkPassword() {
        const containsLetters = /^.*[a-zA-Z]+.*$/;
        const minimum6Chars = /^.{6,}$/;
        return containsLetters.test(passwordText) && minimum6Chars.test(passwordText);
    }

    // --- Шаг 1: запрос восстановления / отправка кода на почту ---
    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        // 🔒 не даём повторно отправить, пока идёт запрос
        if (loading) return;

        setEmailError("");

        const email = emailText.trim().toLowerCase();

        if (!isValidEmail(email)) {
            setEmailError("Неправильная электронная почта");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${BASE_URLS.api}/recover_password`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email }),
            });

            if (response.ok) {
                setStep(2);
            } else {
                let data: any = null;
                try {
                    data = await response.json();
                } catch {
                    // тело может быть пустым / не JSON
                }
                setEmailError(data?.error ?? "Ошибка восстановления пароля");
            }
        } catch (error: any) {
            console.log("Ошибка запроса:", error?.message ?? error);
            setEmailError("Не удалось выполнить запрос");
        } finally {
            setLoading(false);
        }
    }

    // --- Шаг 2: проверка кода (темп. пароля) через бэк ---
    async function handleTemporalPasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        // 🔒 не даём повторно отправить, пока идёт запрос
        if (loading) return;

        setTemporalPasswordError("");

        const code = temporalPassword.trim();
        const email = emailText.trim().toLowerCase();

        if (!code) {
            setTemporalPasswordError("Введите проверочный код");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${BASE_URLS.api}/recover_password/check`, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, code }),
            });

            if (response.ok) {
                setStep(3);
            } else {
                let data: any = null;
                try {
                    data = await response.json();
                } catch {
                    // ignore
                }
                setTemporalPasswordError(
                    data?.error ?? "Неверный временный код"
                );
            }
        } catch (error: any) {
            console.log("Ошибка проверки кода:", error?.message ?? error);
            setTemporalPasswordError("Не удалось выполнить запрос");
        } finally {
            setLoading(false);
        }
    }

    // --- Шаг 3: установка нового пароля ---
    async function handleNewPasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        // 🔒 не даём повторно отправить, пока идёт запрос
        if (loading) return;

        setPasswordError("");

        if (!checkPassword()) {
            setPasswordError(
                "Пароль должен быть от 6 символов и содержать буквы латинского алфавита"
            );
            return;
        }

        const email = emailText.trim().toLowerCase();
        const code = temporalPassword.trim();
        const password = passwordText;

        setLoading(true);
        try {
            const response = await fetch(
                `${BASE_URLS.api}/recover_password/new_password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    body: JSON.stringify({ email, code, password }),
                }
            );

            if (response.ok) {
                window.location.assign(`${BASE_URLS.app}/login`);
            } else {
                let data: any = null;
                try {
                    data = await response.json();
                } catch {
                    // ignore
                }
                setPasswordError(data?.error ?? "Не удалось обновить пароль");
            }
        } catch (error: any) {
            console.log("Ошибка сохранения нового пароля:", error?.message ?? error);
            setPasswordError("Не удалось выполнить запрос");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="page_content" style={{ height: "90vh" }}>
            <HelmetProvider>
                <Helmet title="Восстановление пароля" />
            </HelmetProvider>

            <div
                className="login_window"
                style={{ height: 390, paddingLeft: 35, paddingRight: 35 }}
            >
                <div className="modal_window_title">Восстановление пароля</div>

                {step === 1 && (
                    <>
                        <div
                            style={{
                                textAlign: "center",
                                marginTop: 20,
                            }}
                        >
                            Введите email, который вы использовали при регистрации
                        </div>
                        <form className="registration_form" onSubmit={handleSubmit}>
                            {/* 🔒 блокируем все поля и кнопку, пока loading = true */}
                            <fieldset
                                disabled={loading}
                                style={{ border: "none", padding: 0, margin: 'auto' }}
                            >
                                <Form
                                    handleInput={handleEmailInput}
                                    error={emailError}
                                    text={emailText}
                                    label="Email"
                                    name="email"
                                />
                                <button
                                    type="submit"
                                    className="registration_form_button"
                                    style={{ marginBottom: 0, opacity: loading ? 0.7 : 1 }}
                                >
                                    Восстановить
                                </button>
                            </fieldset>
                        </form>
                    </>
                )}

                {step === 2 && (
                    <>
                        <div
                            style={{
                                textAlign: "center",
                                marginTop: 20,
                                marginBottom: 10,
                            }}
                        >
                            Введите проверочный код, который был направлен вам на почту
                        </div>
                        {!!emailError && (
                            <div
                                style={{
                                    textAlign: "center",
                                    color: "#ff3b30",
                                    marginBottom: 4,
                                    fontSize: 13,
                                }}
                            >
                                {emailError}
                            </div>
                        )}
                        <form
                            className="registration_form"
                            onSubmit={handleTemporalPasswordSubmit}
                        >
                            {/* 🔒 блокируем ввод кода и кнопку на время запроса */}
                            <fieldset
                                disabled={loading}
                                style={{ border: "none", padding: 0, margin: 'auto' }}
                            >
                                <Form
                                    handleInput={handleTemporalPasswordInput}
                                    error={temporalPasswordError}
                                    text={temporalPassword}
                                    label="Проверочный код"
                                    name=""
                                />
                                <button
                                    type="submit"
                                    className="registration_form_button"
                                    style={{ marginBottom: 0, opacity: loading ? 0.7 : 1 }}
                                >
                                    Проверить
                                </button>
                            </fieldset>
                        </form>
                    </>
                )}

                {step === 3 && (
                    <>
                        <div
                            style={{
                                textAlign: "center",
                                marginTop: 20,
                                marginBottom: 10,
                            }}
                        >
                            Придумайте новый пароль
                        </div>
                        <form
                            className="registration_form"
                            onSubmit={handleNewPasswordSubmit}
                        >
                            {/* 🔒 блокируем ввод нового пароля и кнопку */}
                            <fieldset
                                disabled={loading}
                                style={{ border: "none", padding: 0, margin: 'auto' }}
                            >
                                <PasswordForm
                                    handleInput={handlePasswordInput}
                                    error={passwordError}
                                    passwordText={passwordText}
                                    label="Новый пароль"
                                />
                                <button
                                    type="submit"
                                    className="registration_form_button"
                                    style={{ marginBottom: 0, opacity: loading ? 0.7 : 1 }}
                                >
                                    Ввести
                                </button>
                            </fieldset>
                        </form>
                    </>
                )}

                <div className="login_links" style={{ width: "50%" }}>
                    <Link to="/login" className="login_link">
                        Войти
                    </Link>
                    <Link to="/registration" className="login_link">
                        Регистрация
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default RecoverPassword;
