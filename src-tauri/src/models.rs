use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Game {
    pub id: String,
    pub appid: Option<String>,
    pub name: String,
    pub install_dir: Option<String>,
}
