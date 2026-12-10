

USE shrimp_farming;

DELIMITER $$

CREATE TRIGGER audit_user_profiles_insert AFTER INSERT ON user_profiles
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values, changed_by)
    VALUES ('user_profiles', NEW.id, 'INSERT', JSON_OBJECT(
        'id', NEW.id,
        'email', NEW.email,
        'phone_number', NEW.phone_number,
        'full_name', NEW.full_name,
        'role_id', NEW.role_id,
        'is_admin', NEW.is_admin
    ), NEW.id);
END$$

CREATE TRIGGER audit_user_profiles_update AFTER UPDATE ON user_profiles
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values, changed_by)
    VALUES ('user_profiles', NEW.id, 'UPDATE',
    JSON_OBJECT(
        'email', OLD.email,
        'phone_number', OLD.phone_number,
        'full_name', OLD.full_name,
        'role_id', OLD.role_id,
        'is_admin', OLD.is_admin
    ),
    JSON_OBJECT(
        'email', NEW.email,
        'phone_number', NEW.phone_number,
        'full_name', NEW.full_name,
        'role_id', NEW.role_id,
        'is_admin', NEW.is_admin
    ), NEW.id);
END$$

CREATE TRIGGER audit_user_profiles_delete AFTER DELETE ON user_profiles
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, changed_by)
    VALUES ('user_profiles', OLD.id, 'DELETE', JSON_OBJECT(
        'id', OLD.id,
        'email', OLD.email,
        'full_name', OLD.full_name
    ), OLD.id);
END$$

CREATE TRIGGER audit_ponds_insert AFTER INSERT ON ponds
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values, changed_by)
    VALUES ('ponds', NEW.id, 'INSERT', JSON_OBJECT(
        'id', NEW.id,
        'name', NEW.name,
        'area_hectares', NEW.area_hectares,
        'status', NEW.status,
        'investor_id', NEW.investor_id
    ), NEW.user_id);
END$$

CREATE TRIGGER audit_ponds_update AFTER UPDATE ON ponds
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values, changed_by)
    VALUES ('ponds', NEW.id, 'UPDATE',
    JSON_OBJECT(
        'name', OLD.name,
        'area_hectares', OLD.area_hectares,
        'status', OLD.status
    ),
    JSON_OBJECT(
        'name', NEW.name,
        'area_hectares', NEW.area_hectares,
        'status', NEW.status
    ), NEW.user_id);
END$$

CREATE TRIGGER audit_ponds_delete AFTER DELETE ON ponds
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, changed_by)
    VALUES ('ponds', OLD.id, 'DELETE', JSON_OBJECT(
        'name', OLD.name,
        'area_hectares', OLD.area_hectares
    ), OLD.user_id);
END$$

CREATE TRIGGER audit_pond_prep_insert AFTER INSERT ON pond_preparation
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('pond_preparation', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'preparation_date', NEW.preparation_date,
        'done', NEW.done
    ));
END$$

CREATE TRIGGER audit_pond_prep_update AFTER UPDATE ON pond_preparation
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('pond_preparation', NEW.id, 'UPDATE',
    JSON_OBJECT('done', OLD.done, 'notes', OLD.notes),
    JSON_OBJECT('done', NEW.done, 'notes', NEW.notes));
END$$

CREATE TRIGGER audit_pond_prep_delete AFTER DELETE ON pond_preparation
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('pond_preparation', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id,
        'preparation_date', OLD.preparation_date
    ));
END$$

CREATE TRIGGER audit_water_prep_insert AFTER INSERT ON water_preparation
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('water_preparation', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'preparation_date', NEW.preparation_date
    ));
END$$

CREATE TRIGGER audit_water_prep_update AFTER UPDATE ON water_preparation
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('water_preparation', NEW.id, 'UPDATE',
    JSON_OBJECT('done', OLD.done),
    JSON_OBJECT('done', NEW.done));
END$$

CREATE TRIGGER audit_water_prep_delete AFTER DELETE ON water_preparation
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('water_preparation', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id
    ));
END$$

CREATE TRIGGER audit_water_quality_insert AFTER INSERT ON water_quality_tests
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('water_quality_tests', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'test_date', NEW.test_date,
        'temperature', NEW.temperature,
        'ph', NEW.ph
    ));
END$$

CREATE TRIGGER audit_water_quality_update AFTER UPDATE ON water_quality_tests
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('water_quality_tests', NEW.id, 'UPDATE',
    JSON_OBJECT('temperature', OLD.temperature, 'ph', OLD.ph),
    JSON_OBJECT('temperature', NEW.temperature, 'ph', NEW.ph));
END$$

CREATE TRIGGER audit_water_quality_delete AFTER DELETE ON water_quality_tests
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('water_quality_tests', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id,
        'test_date', OLD.test_date
    ));
END$$

CREATE TRIGGER audit_sampling_insert AFTER INSERT ON sampling_sheets
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('sampling_sheets', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'sampling_date', NEW.sampling_date,
        'doc', NEW.doc
    ));
END$$

CREATE TRIGGER audit_sampling_update AFTER UPDATE ON sampling_sheets
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('sampling_sheets', NEW.id, 'UPDATE',
    JSON_OBJECT('average_body_weight', OLD.average_body_weight),
    JSON_OBJECT('average_body_weight', NEW.average_body_weight));
END$$

CREATE TRIGGER audit_sampling_delete AFTER DELETE ON sampling_sheets
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('sampling_sheets', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id,
        'sampling_date', OLD.sampling_date
    ));
END$$

CREATE TRIGGER audit_feed_insert AFTER INSERT ON feed_management
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('feed_management', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'feeding_date', NEW.feeding_date,
        'quantity_kg', NEW.quantity_kg
    ));
END$$

CREATE TRIGGER audit_feed_update AFTER UPDATE ON feed_management
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('feed_management', NEW.id, 'UPDATE',
    JSON_OBJECT('quantity_kg', OLD.quantity_kg),
    JSON_OBJECT('quantity_kg', NEW.quantity_kg));
END$$

CREATE TRIGGER audit_feed_delete AFTER DELETE ON feed_management
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('feed_management', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id,
        'feeding_date', OLD.feeding_date
    ));
END$$

CREATE TRIGGER audit_recommendations_insert AFTER INSERT ON recommendations
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values, changed_by)
    VALUES ('recommendations', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'type', NEW.type,
        'priority', NEW.priority,
        'status', NEW.status
    ), NEW.user_id);
END$$

CREATE TRIGGER audit_recommendations_update AFTER UPDATE ON recommendations
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values, changed_by)
    VALUES ('recommendations', NEW.id, 'UPDATE',
    JSON_OBJECT('status', OLD.status, 'priority', OLD.priority),
    JSON_OBJECT('status', NEW.status, 'priority', NEW.priority),
    NEW.user_id);
END$$

CREATE TRIGGER audit_recommendations_delete AFTER DELETE ON recommendations
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, changed_by)
    VALUES ('recommendations', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id,
        'type', OLD.type
    ), OLD.user_id);
END$$

CREATE TRIGGER audit_investors_insert AFTER INSERT ON investors
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('investors', NEW.id, 'INSERT', JSON_OBJECT(
        'name', NEW.name,
        'investment_amount', NEW.investment_amount
    ));
END$$

CREATE TRIGGER audit_investors_update AFTER UPDATE ON investors
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('investors', NEW.id, 'UPDATE',
    JSON_OBJECT('name', OLD.name, 'investment_amount', OLD.investment_amount),
    JSON_OBJECT('name', NEW.name, 'investment_amount', NEW.investment_amount));
END$$

CREATE TRIGGER audit_investors_delete AFTER DELETE ON investors
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('investors', OLD.id, 'DELETE', JSON_OBJECT(
        'name', OLD.name
    ));
END$$

CREATE TRIGGER audit_investments_insert AFTER INSERT ON investments
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('investments', NEW.id, 'INSERT', JSON_OBJECT(
        'investor_id', NEW.investor_id,
        'amount', NEW.amount
    ));
END$$

CREATE TRIGGER audit_investments_update AFTER UPDATE ON investments
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('investments', NEW.id, 'UPDATE',
    JSON_OBJECT('amount', OLD.amount),
    JSON_OBJECT('amount', NEW.amount));
END$$

CREATE TRIGGER audit_investments_delete AFTER DELETE ON investments
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('investments', OLD.id, 'DELETE', JSON_OBJECT(
        'investor_id', OLD.investor_id,
        'amount', OLD.amount
    ));
END$$

CREATE TRIGGER audit_employees_insert AFTER INSERT ON employees
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('employees', NEW.id, 'INSERT', JSON_OBJECT(
        'name', NEW.name,
        'position', NEW.position
    ));
END$$

CREATE TRIGGER audit_employees_update AFTER UPDATE ON employees
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('employees', NEW.id, 'UPDATE',
    JSON_OBJECT('name', OLD.name, 'status', OLD.status),
    JSON_OBJECT('name', NEW.name, 'status', NEW.status));
END$$

CREATE TRIGGER audit_employees_delete AFTER DELETE ON employees
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('employees', OLD.id, 'DELETE', JSON_OBJECT(
        'name', OLD.name
    ));
END$$

CREATE TRIGGER audit_roles_insert AFTER INSERT ON roles
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('roles', NEW.id, 'INSERT', JSON_OBJECT(
        'name', NEW.name,
        'description', NEW.description
    ));
END$$

CREATE TRIGGER audit_roles_update AFTER UPDATE ON roles
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('roles', NEW.id, 'UPDATE',
    JSON_OBJECT('name', OLD.name, 'permissions', OLD.permissions),
    JSON_OBJECT('name', NEW.name, 'permissions', NEW.permissions));
END$$

CREATE TRIGGER audit_roles_delete AFTER DELETE ON roles
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('roles', OLD.id, 'DELETE', JSON_OBJECT(
        'name', OLD.name
    ));
END$$

CREATE TRIGGER audit_opex_insert AFTER INSERT ON opex
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('opex', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'category', NEW.category,
        'amount', NEW.amount
    ));
END$$

CREATE TRIGGER audit_opex_update AFTER UPDATE ON opex
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('opex', NEW.id, 'UPDATE',
    JSON_OBJECT('amount', OLD.amount, 'category', OLD.category),
    JSON_OBJECT('amount', NEW.amount, 'category', NEW.category));
END$$

CREATE TRIGGER audit_opex_delete AFTER DELETE ON opex
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('opex', OLD.id, 'DELETE', JSON_OBJECT(
        'pond_id', OLD.pond_id,
        'amount', OLD.amount
    ));
END$$

CREATE TRIGGER audit_income_insert AFTER INSERT ON income
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('income', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'category', NEW.category,
        'amount', NEW.amount
    ));
END$$

CREATE TRIGGER audit_income_update AFTER UPDATE ON income
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('income', NEW.id, 'UPDATE',
    JSON_OBJECT('amount', OLD.amount),
    JSON_OBJECT('amount', NEW.amount));
END$$

CREATE TRIGGER audit_income_delete AFTER DELETE ON income
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('income', OLD.id, 'DELETE', JSON_OBJECT(
        'amount', OLD.amount
    ));
END$$

CREATE TRIGGER audit_expenses_insert AFTER INSERT ON expenses
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values)
    VALUES ('expenses', NEW.id, 'INSERT', JSON_OBJECT(
        'pond_id', NEW.pond_id,
        'category', NEW.category,
        'amount', NEW.amount
    ));
END$$

CREATE TRIGGER audit_expenses_update AFTER UPDATE ON expenses
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values)
    VALUES ('expenses', NEW.id, 'UPDATE',
    JSON_OBJECT('amount', OLD.amount),
    JSON_OBJECT('amount', NEW.amount));
END$$

CREATE TRIGGER audit_expenses_delete AFTER DELETE ON expenses
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values)
    VALUES ('expenses', OLD.id, 'DELETE', JSON_OBJECT(
        'amount', OLD.amount
    ));
END$$

DELIMITER ;

