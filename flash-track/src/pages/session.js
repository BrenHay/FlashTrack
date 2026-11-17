import { useState, useEffect } from "react"
import { supabase } from "../utils/supabase";
import { DayPicker } from "@daypicker/react"
import { useNavigate } from "react-router-dom";
import Select from "react-select";

import "./session.css"

export function Session() {
    const navigate = useNavigate();
    const [name, setName] = useState("");
    const [selectedDate, setSelectedDate] = useState(undefined);
    const [statusMessage, setStatusMessage] = useState("");
    const [statusType, setStatusType] = useState("");

    const [options, setOptions] = useState([]);

    const [therapyList, setTherapyList] = useState([{ id: crypto.randomUUID(), therapy: "", measurement: 0.0 }]);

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

    // Gets the therapies from the "therapy" table, and then format them into options

    // For testing using this UID: 5a2854e9-c490-40b5-99f8-c0c1c96be5fc

    const insertSession = async () => {
        // First check if the selected date is defined
        console.log(selectedDate);
        var localDate = "";
        if(name == ""){
            setStatusType("error");
            setStatusMessage("Patient ID not given...")
            return;
        }
        if (selectedDate === undefined) {
            // If not, set it to today
            const today = new Date();
            localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
            console.log(localDate);
        }else{ // Else, set it to selectedDate
            localDate = selectedDate.toLocaleDateString();
        }
        // Then, check to see if there are any therapies that aren't selected
        const hasEmptyTherapy = therapyList.some(element => element.therapy === "");
        if (hasEmptyTherapy) {
            console.log("No therapy selected");
            setStatusType("error");
            setStatusMessage("One or more therapies aren't selected...")
            return;
        }

        // Then map them to an array to be inserted into supabase
        const sessions = therapyList.map(element => ({
            therapy_id: element.therapy,
            patient_id: name,
            date: localDate,
            therapy_metric_measurement: element.measurement
        }));
        console.log(sessions);

        // Then, insert!
        const { data, error } = await supabase
            .from("session")
            .insert(sessions);

        // Error checking
        if(error){
            console.error("Error inserting sessions:", error);
            setStatusType("error");
            setStatusMessage("Failed to create session...")
        }else{
            console.log("Sessions inserted successfully!!");
            setStatusType("success");
            setStatusMessage("Created Session successfully!")
        }
        
    }

    
    // selectedDate?.toLocaleDateString("en-CA")
    const getTherapies = async () => {
        const { data, error } = await supabase
            .from("therapy")
            .select("*");

        if (error) {
            console.error("Error fetching therapies:", error.message);
            return;
        }
        const formattedOptions = data.map((therapy) => ({
            value: therapy.therapy_id,
            label: therapy.therapy_name,
            description: therapy.description,
            metric: therapy.therapy_metric_name
        }));
        setOptions(formattedOptions);
    }

    // First we need to get multiple inputs added when pressing a button
    const addTherapy = () => {
        console.log("Add");
        setTherapyList([...therapyList, { id: crypto.randomUUID(), therapy: "", measurement: 0.0 }])
    }

    const changeTherapy = (value, i) => {
        setTherapyList(prev =>
            prev.map((item, index) =>
                index === i ? { ...item, therapy: value.value } : item
            ));

        console.log(therapyList);
    }

    const changeMeasurement = (value, i) => {
        setTherapyList(prev =>
            prev.map((item, index) =>
                index === i ? { ...item, measurement: value } : item
            ));
    }

    const removeTherapy = (i) => {
        console.log(i);
        if (therapyList.length > 1) {// if there is more than 1 therapy then remove
            setTherapyList(prev => prev.filter((_, index) => index !== i));
        } else {
            console.log("There must be at least one therapy")
        }
    }

    useEffect(() => {
        getTherapies();
    }, []);

    return (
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
                </div>
                <div className="session-card">
                    <div className="therapy-header">
                        <h2>Therapy </h2>
                        <button type="submit" className="add-therapy" onClick={addTherapy}>
                            +
                        </button>
                    </div>

                    {therapyList.map((singleTherapy, index) => (
                        <div className="therapy-row" key={singleTherapy.id}>
                            <Select
                                className="therapy-select"
                                options={options}
                                formatOptionLabel={(option) => (
                                    <div>
                                        <strong>{option.label}</strong>
                                        <div style={{ fontSize: "12px", color: "gray" }}>
                                            {option.description}
                                        </div>
                                        <div style={{ fontSize: "11px", color: "blue" }}>
                                            Metric: {option.metric}
                                        </div>
                                    </div>
                                )}
                                onChange={(e) => { changeTherapy(e, index) }}
                            />
                            <input
                                id="measurement"
                                type="number"
                                placeholder="..."
                                className="therapy-measurement"
                                value={singleTherapy.measurement}
                                onChange={(e) => { changeMeasurement(e.target.value, index); }}
                            />
                            <button type="submit" onClick={() => removeTherapy(index)}>X</button>
                        </div>
                    ))}
                    <div className="therapy-header" style={{ marginTop: "30px" }}>
                        <p>Don't see one you need? Create one here: </p>
                        <button className="create-therapy-button" onClick={() => navigate("/therapy")}> Create Therapy</button>
                    </div>
                </div>

                <div className="session-card">
                    <h2>Date</h2>

                    <DayPicker
                        mode="single"
                        className="session-calendar"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                    />

                    {selectedDate && (
                        <p>
                            Selected Date: {selectedDate.toLocaleDateString()}
                        </p>
                    )}

                    <button type="submit" className="create-button" style={{ marginTop: "20px" }} onClick={() => insertSession()}>
                        Create Session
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