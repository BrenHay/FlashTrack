import { useState, useEffect } from "react"
import { supabase } from "../utils/supabase";
import { BsPencil } from "react-icons/bs";

import "./therapy.css"

export function Therapy() {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [metric, setMetric] = useState("");
    const [statusMessage, setStatusMessage] = useState("");
    const [statusType, setStatusType] = useState("");
    const [therapies, setTherapies] = useState([]);

    // Gets every therapy from the "therapy" table so you can see what already exists
    const getTherapies = async () => {
        const { data, error } = await supabase
            .from("therapy")
            .select("therapy_id, therapy_name, description, therapy_metric_name")
            .order("therapy_name");

        if (error) {
            console.error("Error fetching therapies: ", error.message);
            return;
        }
        setTherapies(data);
    }

    useEffect(() => {
        getTherapies();
    }, []);

    //Inserts therapy into the "therapy" table
    const insertTherapy = async () => {
        // First checks for any empty fields and displays it
        if (metric === "" || description === "" || name === "") {
            setStatusMessage("One or more fields are empty, please fill them out then try again.")
            setStatusType("error");
            return;
        }
        // Then attempts to insert into table
        const { error } = await supabase.from('therapy')
            .insert({ therapy_metric_name: metric, therapy_name: name, description: description })
        // If there was an error, then write to console and show an error message on the site
        if (error) {
            console.error("Error creating therapy: ", error.message)
            setStatusMessage("An Error occured creating therapy...")
            setStatusType("error");
        }
        // Else, display success
        else {
            console.log("Successfully created therapy")
            setStatusMessage("Successfully created therapy!")
            setStatusType("success");
            // Empty the form for the next one and refresh the list below
            setName("");
            setDescription("");
            setMetric("");
            getTherapies();
        }
    }

    return (
        <div>
            <div className="therapy">
                <div className="therapy-card">


                    <header className="therapy-header">
                        <div className="therapy-header-text">
                            <h1>Create Therapy</h1>
                        </div>
                    </header>
                    <h4>Name</h4>
                    <input
                        id="name"
                        type="text"
                        placeholder="New Exercise..."
                        value={name}
                        onChange={(e) => { setName(e.target.value); }}
                    />
                    <h4>Description</h4>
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
                    <button type="submit" className="create-button" onClick={() => insertTherapy()}>
                        Create
                        <BsPencil style={{ color: 'white', fontSize: '20px', marginLeft: '5px' }} />
                    </button>
                    {statusMessage && (
                        <p className={`status-message ${statusType}`}>
                            {statusMessage}
                        </p>
                    )}
                </div>

                <div className="therapy-card">
                    <h2 className="therapy-list-title">Existing Therapies ({therapies.length})</h2>
                    <div className="scrollable-card">


                        {therapies.length === 0 ? (
                            <p className="therapy-list-empty">No therapies yet. Create one above!</p>
                        ) : (
                            <ul className="therapy-list">
                                {therapies.map((therapy) => (
                                    <li key={therapy.therapy_id}>
                                        <div>
                                            <strong>{therapy.therapy_name}</strong>
                                            <p>{therapy.description}</p>
                                        </div>
                                        <span className="therapy-list-metric">{therapy.therapy_metric_name}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}