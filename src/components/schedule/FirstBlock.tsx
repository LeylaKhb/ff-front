import React from "react";

import background from "../../static/background.png";
import cart_and_boxes from "../../static/cart_and_boxes.png";
import "../../styles/home/first_block.css";

const FirstBlock: React.FC = () => {
    const backgroundImage = {
        backgroundImage: `url(${background})`,
        width: '95%',
        height: 350,
        display: 'flex',
        alignItems: 'center',
        borderRadius: 10,
        padding: 20,
        marginBottom: 30,
    };

    return (
        <div style={backgroundImage} className="background-image">
            <div className="first_info">

                <div className="first_info_title" style={{marginBottom: 10}}>
                    Расписание поставок на склады
                </div>
            </div>
            <div className="first_img_cart_div">
                <img src={cart_and_boxes} className="first_img_cart" alt="cart and boxes"/>
            </div>
        </div>
    )
}

export default FirstBlock;