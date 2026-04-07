import React, { useState } from "react";
import PasswordForm from "../forms/PasswordForm";
import { BASE_URLS } from "../../config/urls";
import { apiFetch } from "../../utils/api";
import {BtnSpinner} from "../fields/BtnSpinner";

const ChangePasswordForm: React.FC = () => {
    const [firstPasswordError, setFirstPasswordVError] = useState("");
    const [firstPasswordText, setFirstPasswordText] = useState("");

    const [secondPasswordError, setSecondPasswordVError] = useState("");
    const [secondPasswordText, setSecondPasswordText] = useState("");

    const [success, setSuccess] = useState(false);
    const [isLoading, setIsLoading] = useState(false); // ← флаг загрузки

    function handleFirstPasswordInput(e: React.ChangeEvent<HTMLInputElement>) {
        setFirstPasswordVError("");
        setFirstPasswordText(e.target.value);
        setSuccess(false);
    }

    function handleSecondPasswordInput(e: React.ChangeEvent<HTMLInputElement>) {
        setSecondPasswordVError("");
        setSecondPasswordText(e.target.value);
        setSuccess(false);
    }

    function checkPassword() {
        const containsLetters = /^.*[a-zA-Z]+.*$/;
        const minimum6Chars = /^.{6,}$/;
        return containsLetters.test(secondPasswordText) && minimum6Chars.test(secondPasswordText);
    }

    function handleChangeClick() {
        if (isLoading) return;

        if (!checkPassword()) {
            setSecondPasswordVError("Пароль должен быть от 6 символов и содержать буквы латинского алфавита");
            return;
        }
        if (firstPasswordText === secondPasswordText) {
            setSecondPasswordVError("Пароли не могут совпадать");
            return;
        }

        setIsLoading(true); // ← включаем загрузку

        apiFetch(`${BASE_URLS.api}/change_password`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                old: firstPasswordText,
                new: secondPasswordText,
            }),
        })
            .then((resp) => resp.json())
            .then((data) => {
                if (data["header"] === "error") {
                    setFirstPasswordVError(data["content"]);
                } else {
                    setSuccess(true);
                    setFirstPasswordText("");
                    setSecondPasswordText("");
                }
            })
            .finally(() => setIsLoading(false)); // ← выключаем загрузку
    }

    return (
        <div className="change_password_form">
            Изменить пароль
            <br />
            <br />

            <PasswordForm
                handleInput={handleFirstPasswordInput}
                error={firstPasswordError}
                passwordText={firstPasswordText}
                label="Текущий пароль"
            />

            <PasswordForm
                handleInput={handleSecondPasswordInput}
                error={secondPasswordError}
                passwordText={secondPasswordText}
                label="Новый пароль"
            />

            <button
                type="submit"
                className="registration_form_button"
                onClick={handleChangeClick}
                disabled={isLoading}
                style={{ opacity: isLoading ? 0.7 : 1 }}
            >
                {isLoading ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <BtnSpinner size={18} /> Сохранение...
                    </div>
                ) : (
                    "Изменить пароль"
                )}
            </button>

            {success && (
                <label
                    style={{
                        display: "block",
                        color: "green",
                        marginTop: 25,
                        fontSize: 17,
                    }}
                >
                    Пароль успешно изменён
                </label>
            )}
        </div>
    );
};

export default ChangePasswordForm;
