import React, {useEffect, useState} from "react";
import {Person} from "../../models/Person";
import "../../styles/personal_page/profile_change_form.css";
import Form from "../forms/Form";
import user_profile from "../../static/user_profile.png";
import {BASE_URLS} from "../../config/urls";
import {BtnSpinner} from "../fields/BtnSpinner";
import {apiFetch} from "../../utils/api";
import {useAuth} from "../../context/AuthContext";

interface ProfileChangeFormProps {
    person: Person;
    openSecondPopup: any
}

const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+$/;
const nameCharRegex = /^[a-zA-Zа-яА-Я-]+$/;

const ProfileChangeForm: React.FC<ProfileChangeFormProps> = ({person, openSecondPopup}) => {
    const [emailError, setEmailError] = useState("");
    const [nameValid, setNameValid] = useState(true);

    const [emailText, setEmailText] = useState(person.email);
    const [nameText, setNameText] = useState(person.name);
    const [success, setSuccess] = useState(false);
    const [loading, setLoading] = useState(false);

    const {login} = useAuth();

    useEffect(() => {
        setEmailText(person.email);
        setNameText(person.name);
    }, [person.email, person.name]);

    function checkEmail() {
        const trimmedEmail = emailText.trim();
        if (!emailRegex.test(trimmedEmail)) {
            setEmailError("Неправильная электронная почта");
            return false;
        }
        return true;
    }

    function checkName() {
        const trimmedName = nameText.trim();
        if (trimmedName.length === 0) {
            setNameValid(false);
            return false;
        }
        return true;
    }

    async function handleChanges() {
        const emailOk = checkEmail();
        const nameOk = checkName();
        if (!nameOk || !emailOk) {
            return;
        }

        const trimmedEmail = emailText.trim().toLowerCase();
        const trimmedName = nameText.trim();

        try {
            setLoading(true);
            setSuccess(false);
            setEmailError("");

            const resp = await apiFetch(`${BASE_URLS.api}/change_person`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(new Person(trimmedName, trimmedEmail)),
            });

            const data = await resp.json();

            if (!resp.ok) {
                setEmailError(data.message || "Ошибка сервера");
                return;
            }

            const roles: string[] = data.roles || [];
            login(roles);
            setSuccess(true);
        } catch (e) {
            console.error("Fetch error:", e);
            setEmailError("Произошла ошибка при отправке запроса. Попробуйте позже.");
        } finally {
            setLoading(false);
        }
    }

    function handleNameInput(e: React.ChangeEvent<HTMLInputElement>) {
        let inputValue = e.target.value;
        const lastChar = inputValue.charAt(inputValue.length - 1);

        if (lastChar && !nameCharRegex.test(lastChar)) {
            inputValue = inputValue.slice(0, -1);
            e.target.value = inputValue;
        }

        setNameValid(true);
        setEmailError("");
        setSuccess(false);
        setNameText(inputValue.trim());
    }

    function handleEmailInput(e: React.ChangeEvent<HTMLInputElement>) {
        const inputValue = e.target.value;
        setEmailError("");
        setNameValid(true);
        setSuccess(false);
        setEmailText(inputValue.trim());
    }

    return (
        <div className="profile_change_div_form">
            <label style={{fontWeight: 600}}>Изменить профиль</label>
            <form className="change_profile_form">
                <div className="change_photo_div">
                    <img src={user_profile} alt="user profile"/>
                </div>

                <Form
                    handleInput={handleNameInput}
                    error={nameValid ? "" : "Поле не может быть пустым"}
                    text={nameText}
                    label="Имя"
                    name="name"
                    defaultValue={person.name}
                />

                <Form
                    handleInput={handleEmailInput}
                    error={emailError}
                    text={emailText}
                    label="Email"
                    name="email"
                    defaultValue={person.email}
                />

                <div className="change_password_div">
                    Пароль
                    <label className="change_password_button" onClick={openSecondPopup}>
                        Изменить
                    </label>
                </div>

                <div className="change_profile_buttons">
                    <label className="cancel_changes">Отмена</label>
                    <label className="submit_changes" onClick={handleChanges}>
                        {loading ? <BtnSpinner/> : "Сохранить"}
                    </label>
                </div>

                <label
                    style={{
                        display: success ? "initial" : "none",
                        color: "green",
                        marginTop: 25,
                        textAlign: "center",
                        fontSize: 17,
                    }}
                >
                    Данные успешно изменены
                </label>
            </form>
        </div>
    );
};

export default ProfileChangeForm;
