package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/nfnt/resize"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"

	"fallpaper/backend/models"
)

type App struct {
	ctx           context.Context
	db            *gorm.DB
	project       *models.Project
	tempFilePath  string // 临时文件路径（未保存时使用）
	isSaved       bool   // 项目是否已保存到用户指定路径
}

func NewApp() *App {
	return &App{}
}

// Startup callback
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// 创建新项目
func (a *App) CreateProject() error {
	// 创建临时文件
	tempFile, err := os.CreateTemp("", "fallpaper_*.db")
	if err != nil {
		return fmt.Errorf("failed to create temp file: %w", err)
	}
	tempFilePath := tempFile.Name()
	tempFile.Close()

	// 打开数据库
	db, err := gorm.Open(sqlite.Open(tempFilePath), &gorm.Config{})
	if err != nil {
		os.Remove(tempFilePath) // 清理临时文件
		return fmt.Errorf("failed to open database: %w", err)
	}

	// 自动迁移表结构
	err = db.AutoMigrate(&models.Project{}, &models.Table{}, &models.Column{}, &models.Row{}, &models.Cell{})
	if err != nil {
		db = nil
		os.Remove(tempFilePath) // 清理临时文件
		return fmt.Errorf("failed to migrate database: %w", err)
	}

	// 不创建默认表格，用户从空白开始

	a.db = db
	a.tempFilePath = tempFilePath
	a.isSaved = false

	// 创建项目记录（可选）
	a.project = &models.Project{
		Name: "新建多维表格", // 默认名称
		Path: tempFilePath, // 临时路径
		UpdateAt: time.Now(),
	}

	return nil
}

// 打开项目
func (a *App) OpenProject(path string) error {
	db, err := gorm.Open(sqlite.Open(path), &gorm.Config{})
	if err != nil {
		return err
	}

	err = db.AutoMigrate(&models.Project{}, &models.Table{}, &models.Column{}, &models.Row{}, &models.Cell{})
	if err != nil {
		return err
	}

	a.db = db
	a.tempFilePath = "" // 不是临时文件
	a.isSaved = true    // 已保存项目

	// 从文件路径提取项目名称（去除扩展名）
	projectName := filepath.Base(path)
	if ext := filepath.Ext(projectName); ext != "" {
		projectName = projectName[:len(projectName)-len(ext)]
	}

	a.project = &models.Project{
		Name: projectName,
		Path: path,
		UpdateAt: time.Now(),
	}
	return nil
}

// 获取所有表
func (a *App) GetTables() ([]models.Table, error) {
	var tables []models.Table
	err := a.db.Find(&tables).Error
	return tables, err
}

// 获取表格结构（列定义）
func (a *App) GetTableStructure(tableID uint) ([]models.Column, error) {
	var cols []models.Column
	err := a.db.Where("table_id = ?", tableID).Order("order ASC").Find(&cols).Error
	return cols, err
}

// 获取行数据（分页）
func (a *App) GetRows(tableID uint, limit, offset int) ([]models.Row, error) {
	var rows []models.Row
	err := a.db.Where("table_id = ?", tableID).Limit(limit).Offset(offset).Find(&rows).Error
	if err != nil {
		return nil, err
	}

	// 预加载 Cells
	for i := range rows {
		a.db.Where("row_id = ?", rows[i].ID).Find(&rows[i].Cells)
	}
	return rows, nil
}

// 创建新行
func (a *App) CreateRow(tableID uint) (uint, error) {
	row := models.Row{TableID: tableID}
	err := a.db.Create(&row).Error
	return row.ID, err
}

// 更新单元格
func (a *App) UpdateCell(rowID, columnID uint, value string) error {
	cell := models.Cell{RowID: rowID, ColumnID: columnID, Value: value}
	return a.db.Save(&cell).Error
}

// 上传图片（转 Base64）
func (a *App) UploadImage(fileData []byte, mimeType string) (string, error) {
	img, _, err := image.Decode(bytes.NewReader(fileData))
	if err != nil {
		return "", err
	}

	// 压缩缩放（最大宽度 2000px）
	img = resize.Resize(2000, 0, img, resize.Lanczos3)

	var buf bytes.Buffer
	if strings.Contains(mimeType, "png") {
		png.Encode(&buf, img)
	} else {
		jpeg.Encode(&buf, img, &jpeg.Options{Quality: 80})
	}

	base64Str := base64.StdEncoding.EncodeToString(buf.Bytes())
	return fmt.Sprintf("%s;base64,%s", mimeType, base64Str), nil
}

// 删除行
func (a *App) DeleteRow(rowID uint) error {
	return a.db.Delete(&models.Row{}, rowID).Error
}

// 保存项目
func (a *App) SaveProject() error {
	// SQLite 自动保存，此处可留空或做额外处理
	return nil
}

// 另存项目为
func (a *App) SaveProjectAs(path string, name ...string) error {
	if a.db == nil {
		return fmt.Errorf("no project opened")
	}

	// 如果已经是保存的项目，直接使用当前数据库
	if a.isSaved && a.project != nil && a.project.Path == path {
		// 已经是同一路径，无需操作
		return nil
	}

	// 复制数据库文件到新路径
	var sourcePath string
	if a.tempFilePath != "" {
		sourcePath = a.tempFilePath
	} else if a.project != nil && a.project.Path != "" {
		sourcePath = a.project.Path
	} else {
		return fmt.Errorf("no source database file found")
	}

	// 复制文件
	sourceFile, err := os.Open(sourcePath)
	if err != nil {
		return fmt.Errorf("failed to open source database: %w", err)
	}
	defer sourceFile.Close()

	destFile, err := os.Create(path)
	if err != nil {
		return fmt.Errorf("failed to create destination file: %w", err)
	}
	defer destFile.Close()

	_, err = io.Copy(destFile, sourceFile)
	if err != nil {
		return fmt.Errorf("failed to copy database file: %w", err)
	}

	// 更新项目状态
	a.isSaved = true

	// 清理临时文件（如果是临时文件）
	if a.tempFilePath != "" && a.tempFilePath != path {
		os.Remove(a.tempFilePath) // 注意：如果复制失败，临时文件仍存在
		a.tempFilePath = ""
	}

	// 确定项目名称
	var projectName string
	if len(name) > 0 && name[0] != "" {
		// 使用用户提供的名称
		projectName = name[0]
	} else {
		// 从文件路径提取项目名称
		projectName = filepath.Base(path)
		if ext := filepath.Ext(projectName); ext != "" {
			projectName = projectName[:len(projectName)-len(ext)]
		}
	}

	// 更新项目信息
	a.project = &models.Project{
		Name: projectName,
		Path: path,
		UpdateAt: time.Now(),
	}

	// 重新打开数据库连接（指向新路径）
	db, err := gorm.Open(sqlite.Open(path), &gorm.Config{})
	if err != nil {
		return fmt.Errorf("failed to reopen database: %w", err)
	}
	a.db = db

	return nil
}

// 获取项目信息
func (a *App) GetProjectInfo() (*models.Project, error) {
	if a.project == nil {
		return nil, fmt.Errorf("no project opened")
	}
	return a.project, nil
}
