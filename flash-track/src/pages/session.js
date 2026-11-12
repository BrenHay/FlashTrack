import { useState } from "react"
import { supabase } from "../utils/supabase";

import "./session.css"

export function Session()
{
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [metric, setMetric] = useState("");
    const [statusMessage, setStatusMessage] = useState("");
    const [statusType, setStatusType] = useState("");

    const [therapyList, setTherapyList] = useState([{therapy: "", measurement: 0.0}]);

    //Inserts therapy into the "session" table
    // const insertTherapy = async() =>{
    //     // First checks for any empty fields and displays it
    //     if(metric === "" || description === "" || name === ""){
    //         setStatusMessage("One or more fields are empty, please fill them out then try again.")
    //         setStatusType("error");
    //         return;
    //     }
    //     // Then attempts to insert into table
    //     const { error } = await supabase.from('therapy')
    //     .insert({therapy_metric_name: metric, therapy_name: name, description: description})
    //     // If there was an error, then write to console and show an error message on the site
    //     if(error){
    //         console.error("Error creating therapy: ", error.message)
    //         setStatusMessage("An Error occured creating therapy...")
    //         setStatusType("error");
    //     }
    //     // Else, display success
    //     else{
    //         console.log("Successfully created therapy")
    //         setStatusMessage("Successfully created therapy!")
    //         setStatusType("success");
    //     }
    // }

    // First we need to get multiple inputs added when pressing a button
    const addTherapy = () => {
        setTherapyList([...therapyList, {therapy: "", measurement: 0.0}])
    }

    return(
        <div>
            <div className="session">
                <div className="session-card">
                    <header className="session-header">
                        <div className="session-header-text">
                            <h1>Create Session</h1>
                        </div>
                    </header>
                    <h4>Patient ID</h4>
                    <input
                        id="name"
                        type="text"
                        placeholder="New Exercise..."
                        value={name}
                        onChange={(e) => { setName(e.target.value); }}
                    />
                    <h4>Therapy</h4>

                    {therapyList.map((singleTherapy, index) => (
                        <div key={index}>
                            <input
                                id="description"
                                type="text"
                                placeholder="Do 5 jumping jacks..."
                                value={description}
                                onChange={(e) => { setDescription(e.target.value); }}
                            />
                            <input
                                id="description"
                                type="text"
                                placeholder="Do 5 jumping jacks..."
                                value={description}
                                onChange={(e) => { setDescription(e.target.value); }}
                            />
                        </div>
                    ))}

                    <button type="submit" className="create-button" onClick={addTherapy}>
                        Add Therapy
                    </button>

                    <input
                        id="description"
                        type="text"
                        placeholder="Do 5 jumping jacks..."
                        value={description}
                        onChange={(e) => { setDescription(e.target.value); }}
                    />
                    <h4>Metric</h4>
                    <input
                        id="metric"
                        type="text"
                        placeholder="Heart Rate..."
                        value={metric}
                        onChange={(e) => { setMetric(e.target.value); }}
                    />
                    <button type="submit" className="create-button">
                        Create 
                    </button>
                    {statusMessage && (
                        <p className={`status-message ${statusType}`}>
                            {statusMessage}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )   
}