import React from "react";

interface FormProps {
    handleInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
    error: string;
    text: string;
    label: string;
    name: string;
    defaultValue?: string;
}

const Form: React.FC<FormProps> = ({
                                       handleInput,
                                       error,
                                       text,
                                       label,
                                       name,
                                       defaultValue
                                   }) => {
    const filled = text !== "";

    return (
        <div className={`field ${filled ? "field--filled" : ""}`}>
            <input
                type="text"
                className="registration_input"
                onInput={handleInput}
                name={name}
                id={name}
                defaultValue={defaultValue}
            />

            {/* 👇 ВАЖНО: label вместо div */}
            <label htmlFor={name} className="login_form_label">
                {label}
            </label>

            <div
                className="form_error"
                style={{ visibility: error ? "visible" : "hidden" }}
            >
                {error}
            </div>
        </div>
    );
};

export default Form;
