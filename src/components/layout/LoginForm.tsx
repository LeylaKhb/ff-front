import React, { useState } from "react";
import { Person } from "../../models/Person";
import PasswordForm from "../forms/PasswordForm";
import Form from "../forms/Form";
import { BASE_URLS } from "../../config/urls";
import {BtnSpinner} from "../fields/BtnSpinner";
import {useAuth} from "../../context/AuthContext";

interface LoginFormProps {
    location: "registration" | "login";
}

const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+$/;
const nameCharRegex = /^[a-zA-Zа-яА-Я-]+$/;
const passwordLettersRegex = /^.*[a-zA-Z]+.*$/;
const passwordLengthRegex = /^.{6,}$/;

const LoginForm: React.FC<LoginFormProps> = ({ location }) => {
    const isRegistration = location === "registration";

    const [emailText, setEmailText] = useState("");
    const [passwordText, setPasswordText] = useState("");
    const [nameText, setNameText] = useState("");

    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [nameValid, setNameValid] = useState(true);
    const [checkboxChecked, setCheckboxChecked] = useState(false);
    const [checkboxError, setCheckboxError] = useState("");
    const [formError, setFormError] = useState(""); // общий текст ошибки (например, сеть)
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();

    function handleEmailInput(e: React.ChangeEvent<HTMLInputElement>) {
        setEmailError("");
        setFormError("");
        setEmailText(e.target.value.trim());
    }

    function handlePasswordInput(e: React.ChangeEvent<HTMLInputElement>) {
        setPasswordError("");
        setFormError("");
        setPasswordText(e.target.value);
    }

    function handleNameInput(e: React.ChangeEvent<HTMLInputElement>) {
        let inputValue = e.target.value;
        const lastChar = inputValue.charAt(inputValue.length - 1);

        if (lastChar && !nameCharRegex.test(lastChar)) {
            // не даём вводить лишние символы
            e.target.value = inputValue.slice(0, -1);
            inputValue = e.target.value;
        }

        setNameValid(true);
        setFormError("");
        setNameText(inputValue.trim());
    }

    function handleCheckboxChange(e: React.ChangeEvent<HTMLInputElement>) {
        setCheckboxChecked(e.target.checked);
        setCheckboxError("");
    }

    function checkEmail() {
        if (!emailRegex.test(emailText)) {
            setEmailError("Неправильная электронная почта");
            return false;
        }
        return true;
    }

    function checkName() {
        if (!isRegistration) return true; // при логине имя не проверяем

        if (nameText.length === 0) {
            setNameValid(false);
            return false;
        }
        return true;
    }

    function checkPassword() {
        if (
            !passwordLettersRegex.test(passwordText) ||
            !passwordLengthRegex.test(passwordText)
        ) {
            setPasswordError(
                "Пароль должен быть от 6 символов и содержать буквы латинского алфавита"
            );
            return false;
        }
        return true;
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setFormError("");

        const isEmailOk = checkEmail();
        const isNameOk = checkName();
        const isPasswordOk = checkPassword();

        if (isRegistration && !checkboxChecked) {
            setCheckboxError("Вы должны согласиться с политикой конфиденциальности");
            return;
        } else {
            setCheckboxError("");
        }

        if (!isEmailOk || !isPasswordOk || !isNameOk) return;

        const person = new Person(nameText, emailText.toLowerCase(), passwordText);

        const url =
            location === "registration"
                ? `${BASE_URLS.api}/registration`
                : `${BASE_URLS.api}/login`;

        try {
            setLoading(true);

            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json"},
                body: JSON.stringify(person),
            });

            const data = await res.json();

            if (!res.ok) {
                setEmailError(data.message);
                return;
            }

            const roles: string[] = data.roles || [];
            login(roles);

            window.location.assign(`${BASE_URLS.app}/personal_account`);
        } catch (error: any) {
            console.error("Fetch error:", error);
            setFormError("Произошла ошибка при отправке запроса. Попробуйте позже.");
        } finally {
            setLoading(false);
        }
    }

    const buttonText = isRegistration ? "Зарегистрироваться" : "Войти";

    return (
        <form
            action=""
            method="POST"
            className="registration_form"
            onSubmit={handleSubmit}
        >
            {isRegistration && (
                <Form
                    handleInput={handleNameInput}
                    error={nameValid ? "" : "Поле не может быть пустым"}
                    text={nameText}
                    label="Имя"
                    name="name"
                />
            )}

            <Form
                handleInput={handleEmailInput}
                error={emailError}
                text={emailText}
                label="Email"
                name="email"
            />

            <PasswordForm
                handleInput={handlePasswordInput}
                error={passwordError}
                passwordText={passwordText}
                label="Пароль"
            />

            {checkboxError && (
                <div className="form_error">
                    {checkboxError}
                </div>
            )}

            {formError && (
                <div className="form_error">
                    {formError}
                </div>
            )}

            <button
                style={{ margin: "25px auto auto" }}
                type="submit"
                className="registration_form_button"
                disabled={loading}
            >
                {loading ? <BtnSpinner/> : buttonText}
            </button>
        </form>
    );
};

export default LoginForm;
