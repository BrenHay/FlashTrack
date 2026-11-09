import { useState } from "react"
import { supabase } from "../utils/supabase";

import "./therapy.css"

export function Therapy()
{
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [metric, setMetric] = useState("");

    const insertTherapy = async() =>{
        const { error } = await supabase.from('therapy')
        .insert({therapy_metric_name: metric, therapy_name: name, description: description})
        if(error){
            console.error("Error creating therapy: ", error.message)
        }
        else{
            console.log("Successfully created therapy")
        }
    }

    return(
        <>
            <b>Create Exercise</b>
            <div className="profile">
                Exercice name
                <input
                            className="therapy"
                            id="name"
                            type="text"
                            placeholder="New Exercise..."
                            value={name}
                            onChange={(e) => { setName(e.target.value);}}
                        />
                Exercise Description
                <input
                            id="description"
                            type="text"
                            placeholder="Do 5 jumping jacks..."
                            value={description}
                            onChange={(e) => { setDescription(e.target.value);}}
                        />
                Metric
                <input
                            id="metric"
                            type="text"
                            placeholder="Heart Rate..."
                            value={metric}
                            onChange={(e) => { setMetric(e.target.value);}}
                        />
                <button type="submit" onClick={() => insertTherapy()}>
                        Create
                    </button>
            </div>
        </>
    )   
}