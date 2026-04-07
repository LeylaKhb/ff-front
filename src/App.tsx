import React, {useEffect, useState} from 'react';
import {BrowserRouter, Route, Routes} from 'react-router-dom';
import './styles/App.css';
import Layout from "./components/layout/Layout";
import Registration from "./pages/Registration";
import Login from "./pages/Login";
import PersonalAccount from "./pages/PersonalAccount";
import Schedule from "./pages/Schedule";
import Calculator from "./pages/Calculator";
import CurrentOrders from "./pages/CurrentOrders";
import AllOrders from "./pages/AllOrders";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import RecoverPassword from "./pages/RecoverPassword";
import ErrorPage from "./pages/ErrorPage";
import {AuthProvider} from "./context/AuthContext";
import AdminRoute from "./components/routes/AdminRoute";
import AuthRoute from "./components/routes/AuthRoute";
import NotAuthRoute from "./components/routes/NotAuthRoute";
import ServiceUsersAdminPage from "./pages/admin/ServiceUsersAdminPage";
import AdminHomePage from "./pages/admin/AdminHomePage";
import AdminChangeOrderPage from "./pages/admin/AdminChangeOrderPage";
import AdminSuppliesPage from "./pages/admin/AdminSuppliesPage";
import AdminDirectionsPage from "./pages/admin/AdminDirectionsPage";


function App() {
    const [popupVisible, setPopupVisible] = useState(false);

    useEffect(() => {
        const daysInterval = 4;
        const lastShown = localStorage.getItem("popupLastShown");

        let shouldShow = true;

        if (lastShown) {
            const lastDate = new Date(parseInt(lastShown, 10));
            const now = new Date();
            const diffDays = (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);

            if (diffDays < daysInterval) {
                shouldShow = false;
            }
        }

        if (shouldShow) {
            setPopupVisible(true);
            document.body.style.overflow = "hidden";
        }
    }, []);

    const handleClose = () => {
        setPopupVisible(false);
        localStorage.setItem("popupLastShown", Date.now().toString());
        document.body.style.overflow = "scroll";
    };

    return (
        <BrowserRouter>
                <AuthProvider>
                    <Layout>
                        <Routes>
                            <Route path="/" element={<NotAuthRoute element={<Schedule/>}/>}/>
                            <Route path="/registration" element={<NotAuthRoute element={<Registration/>}/>}/>
                            <Route path="/login" element={<NotAuthRoute element={<Login/>}/>}/>
                            <Route path="/recover_password" element={<NotAuthRoute element={<RecoverPassword/>}/>}/>
                            <Route path="/calculator" element={<NotAuthRoute element={<Calculator/>}/>}/>
                            <Route path="/schedule" element={<NotAuthRoute element={<Schedule/>}/>}/>

                            <Route path="/personal_account" element={<AuthRoute element={<PersonalAccount/>}/>}/>
                            <Route path="/current_orders" element={<AuthRoute element={<CurrentOrders/>}/>}/>
                            <Route path="/orders_history" element={<AuthRoute element={<AllOrders/>}/>}/>

                            <Route path="/admin_page" element={<AdminRoute element={<AdminHomePage/>}
                                                                           requiredRoles={["ROLE_ADMIN"]}/>}/>
                            <Route path="/admin/orders" element={<AdminRoute element={<AdminOrdersPage/>}
                                                                             requiredRoles={["ROLE_ADMIN_ORDERS"]}/>}/>
                            <Route path="/admin/orders/:id" element={<AdminRoute element={<AdminChangeOrderPage/>}
                                                                                 requiredRoles={["ROLE_ADMIN_ORDERS"]}/>}/>
                            <Route path="/admin/workers" element={<AdminRoute element={<ServiceUsersAdminPage/>}
                                                                              requiredRoles={["ROLE_ADMIN_WORKERS"]}/>}/>
                            <Route path="/admin/supplies" element={<AdminRoute element={<AdminSuppliesPage/>}
                                                                               requiredRoles={["ROLE_ADMIN_SUPPLIES"]}/>}/>
                            <Route path="/admin/directions" element={<AdminRoute element={<AdminDirectionsPage/>}
                                                                                 requiredRoles={["ROLE_ADMIN_DIRECTIONS"]}/>}/>

                            <Route path="/403" element={<ErrorPage code={403} title="Доступ запрещён"/>}/>
                            <Route path="*" element={<ErrorPage code={404} title="Страница не найдена"/>}/>
                        </Routes>
                    </Layout>
                </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
