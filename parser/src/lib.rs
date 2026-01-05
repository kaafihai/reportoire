use quick_junit::Report;
use wasm_bindgen::prelude::*;
use arrow::array::{ArrayRef, StringArray, UInt64Array, Float64Array, BooleanArray};
use arrow::datatypes::{Schema, Field, DataType};
use arrow::record_batch::RecordBatch;
use arrow_ipc::writer::StreamWriter;
use std::sync::Arc;

#[wasm_bindgen]
pub fn deserialize(xml: String) -> Result<Vec<u8>, String> {
    let report = Report::deserialize_from_str(&xml)
        .map_err(|e| format!("Failed to deserialize report: {}", e))?;

    // Convert report to Arrow RecordBatch
    let record_batch = report_to_arrow(&report)
        .map_err(|e| format!("Failed to convert to Arrow: {}", e))?;

    // Serialize to Arrow IPC format
    let mut buffer = Vec::new();
    {
        let mut writer = StreamWriter::try_new(&mut buffer, &record_batch.schema())
            .map_err(|e| format!("Failed to create Arrow writer: {}", e))?;

        writer.write(&record_batch)
            .map_err(|e| format!("Failed to write Arrow data: {}", e))?;

        writer.finish()
            .map_err(|e| format!("Failed to finish Arrow stream: {}", e))?;
    }

    Ok(buffer)
}

fn report_to_arrow(report: &Report) -> Result<RecordBatch, Box<dyn std::error::Error>> {
    // Collect all test cases from all test suites
    let mut names = Vec::new();
    let mut classnames = Vec::new();
    let mut times = Vec::new();
    let mut statuses = Vec::new();

    for suite in &report.test_suites {
        for case in &suite.cases {
            names.push(case.name.clone());
            classnames.push(case.classname.clone().unwrap_or_default());
            times.push(case.time.map(|d| d.as_secs_f64()).unwrap_or(0.0));

            let status = if case.status.is_success() {
                "passed"
            } else if case.status.is_failure() {
                "failed"
            } else if case.status.is_error() {
                "error"
            } else {
                "skipped"
            };
            statuses.push(status.to_string());
        }
    }

    // Create Arrow schema
    let schema = Schema::new(vec![
        Field::new("name", DataType::Utf8, false),
        Field::new("classname", DataType::Utf8, false),
        Field::new("time", DataType::Float64, false),
        Field::new("status", DataType::Utf8, false),
    ]);

    // Create Arrow arrays
    let name_array: ArrayRef = Arc::new(StringArray::from(names));
    let classname_array: ArrayRef = Arc::new(StringArray::from(classnames));
    let time_array: ArrayRef = Arc::new(Float64Array::from(times));
    let status_array: ArrayRef = Arc::new(StringArray::from(statuses));

    // Create RecordBatch
    let batch = RecordBatch::try_new(
        Arc::new(schema),
        vec![name_array, classname_array, time_array, status_array],
    )?;

    Ok(batch)
}
