import { useState } from "react"

export function Exercise()
{
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [metric, setMetric] = useState("");
    const [measurement, setMeasurement] = useState("");

    return(
        <>
            <b>Create Exercise</b>
            <div>
                Exercice name
                <input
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
                Measurement
                <input
                            id="measurement"
                            type="text"
                            placeholder="HR"
                            value={measurement}
                            onChange={(e) => { setMeasurement(e.target.value);}}
                        />
            </div>
        </>
    )   
}