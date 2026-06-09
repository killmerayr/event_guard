const pool = require('../config/database');

// Generic get all function for reference tables
const getAll = (tableName, idField) => {
  return async (req, res) => {
    try {
      const [rows] = await pool.query(`SELECT * FROM ${tableName}`);
      res.status(200).json({
        success: true,
        status: 200,
        data: rows,
        count: rows.length
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        status: 500,
        message: `Failed to fetch ${tableName}`,
        error: error.message
      });
    }
  };
};

// Generic get by ID function for reference tables
const getById = (tableName, idField) => {
  return async (req, res) => {
    try {
      const { id } = req.params;
      const [rows] = await pool.query(`SELECT * FROM ${tableName} WHERE ${idField} = ?`, [id]);
      
      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          status: 404,
          message: `${tableName} entry not found`
        });
      }
      
      res.status(200).json({
        success: true,
        status: 200,
        data: rows[0]
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        status: 500,
        message: `Failed to fetch ${tableName} entry`,
        error: error.message
      });
    }
  };
};

// Generic create function for reference tables
const create = (tableName, idField) => {
  return async (req, res) => {
    try {
      const { name } = req.body;
      
      if (!name) {
        return res.status(400).json({
          success: false,
          status: 400,
          message: 'Name field is required'
        });
      }
      
      const [result] = await pool.query(`INSERT INTO ${tableName} (name) VALUES (?)`, [name]);
      
      res.status(201).json({
        success: true,
        status: 201,
        message: `${tableName} entry created successfully`,
        data: {
          [idField]: result.insertId,
          name: name
        }
      });
    } catch (error) {
      console.error(error);
      
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          status: 409,
          message: `${tableName} entry with this name already exists`
        });
      }
      
      res.status(500).json({
        success: false,
        status: 500,
        message: `Failed to create ${tableName} entry`,
        error: error.message
      });
    }
  };
};

// Generic update function for reference tables
const update = (tableName, idField) => {
  return async (req, res) => {
    try {
      const { id } = req.params;
      const { name } = req.body;
      
      if (!name) {
        return res.status(400).json({
          success: false,
          status: 400,
          message: 'Name field is required'
        });
      }
      
      const [result] = await pool.query(`UPDATE ${tableName} SET name = ? WHERE ${idField} = ?`, [name, id]);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          status: 404,
          message: `${tableName} entry not found`
        });
      }
      
      res.status(200).json({
        success: true,
        status: 200,
        message: `${tableName} entry updated successfully`
      });
    } catch (error) {
      console.error(error);
      
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          status: 409,
          message: `${tableName} entry with this name already exists`
        });
      }
      
      res.status(500).json({
        success: false,
        status: 500,
        message: `Failed to update ${tableName} entry`,
        error: error.message
      });
    }
  };
};

// Generic delete function for reference tables
const deleteEntry = (tableName, idField) => {
  return async (req, res) => {
    try {
      const { id } = req.params;
      const [result] = await pool.query(`DELETE FROM ${tableName} WHERE ${idField} = ?`, [id]);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          status: 404,
          message: `${tableName} entry not found`
        });
      }
      
      res.status(200).json({
        success: true,
        status: 200,
        message: `${tableName} entry deleted successfully`
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        status: 500,
        message: `Failed to delete ${tableName} entry`,
        error: error.message
      });
    }
  };
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  deleteEntry
};
