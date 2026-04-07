import React from "react";
import {Link} from "react-router-dom";
import {useAuth} from "../../context/AuthContext";

interface MenuHeaderProps {
    handleMenuLinks: any;
}

const MenuHeader: React.FC<MenuHeaderProps> = ({handleMenuLinks}) => {
    const { isAuth, isAdmin } = useAuth();

    return (
        <div className="menu">
            <ul role="list" className="menu_ul" onClick={handleMenuLinks}>

                <li className="menu_li">
                    <a className="menu_li_link" href="/schedule">Расписание поставок</a>
                </li>

                {!isAuth &&
                  <>
                    <li className="menu_li">
                      <a className="menu_li_link" href="/login">Войти</a>
                    </li>
                    <li className="menu_li">
                      <a className="menu_li_link" href="/registration">Зарегистрироваться</a>
                    </li>
                  </>
                }

                {isAuth &&
                  <li className="menu_li">
                    <a className="menu_li_link" href="/personal_account">Личный кабинет</a>
                  </li>
                }
                {isAuth && isAdmin &&
                  <li className="menu_li">
                    <a className="menu_li_link" href="/admin_page">Админка</a>
                  </li>}
            </ul>
        </div>
    )
}
export default MenuHeader;